"""Tests for OrderFlow CSV preservation, seeded generation, search, flags, replies, and API."""

from __future__ import annotations

import csv
from datetime import datetime, timedelta
from pathlib import Path
from fastapi.testclient import TestClient

from app.config import Settings, get_settings
from app.main import create_app
from app.services.orderflow.csv_repo import load_orderflow_repository
from app.services.orderflow.flags import (
    evaluate_shipment_delay,
    has_multiple_open_tickets,
)
from app.services.orderflow.models import OrderRecord
from app.services.orderflow.reply_generator import generate_suggested_reply
from app.services.orderflow.search import search_orders
from app.services.orderflow.seed_orders import (
    DEFAULT_SEED,
    SUPPLIED_ORDER_COLUMNS,
    generate_orders_dataset,
)


def _repo_root() -> Path:
    return Path(__file__).resolve().parents[2]


def test_supplied_csv_files_and_rows_are_preserved() -> None:
    root = _repo_root()
    supplied_orders = root / "data" / "supplied" / "orders.csv"
    supplied_tickets = root / "data" / "supplied" / "tickets.csv"
    combined_orders = root / "data" / "orders.csv"
    tickets = root / "data" / "tickets.csv"

    with supplied_orders.open("r", encoding="utf-8", newline="") as f:
        sup_reader = csv.DictReader(f)
        assert list(sup_reader.fieldnames or []) == SUPPLIED_ORDER_COLUMNS
        sup_rows = list(sup_reader)

    assert [r["order_id"] for r in sup_rows] == [
        "DB10231",
        "DB10232",
        "DB10233",
        "DB10234",
    ]

    with combined_orders.open("r", encoding="utf-8", newline="") as f:
        comb_reader = csv.DictReader(f)
        assert list(comb_reader.fieldnames or []) == SUPPLIED_ORDER_COLUMNS
        comb_rows = list(comb_reader)

    assert len(comb_rows) == 1004
    assert comb_rows[:4] == sup_rows

    with supplied_tickets.open("r", encoding="utf-8", newline="") as f:
        sup_t_reader = csv.DictReader(f)
        assert list(sup_t_reader.fieldnames or []) == [
            "ticket_id",
            "customer_phone",
            "created_at",
            "channel",
            "message",
            "status",
        ]
        sup_t_rows = list(sup_t_reader)

    with tickets.open("r", encoding="utf-8", newline="") as f:
        t_rows = list(csv.DictReader(f))

    assert sup_t_rows == t_rows
    assert [r["ticket_id"] for r in t_rows] == ["T501", "T502"]


def test_seeded_order_generation_is_reproducible(tmp_path: Path) -> None:
    supplied = _repo_root() / "data" / "supplied" / "orders.csv"

    run_a_orders = tmp_path / "a_orders.csv"
    run_a_shipments = tmp_path / "a_shipments.csv"
    run_b_orders = tmp_path / "b_orders.csv"
    run_b_shipments = tmp_path / "b_shipments.csv"

    stats_a = generate_orders_dataset(
        supplied_orders_path=supplied,
        output_orders_path=run_a_orders,
        output_shipments_path=run_a_shipments,
        seed=DEFAULT_SEED,
    )
    stats_b = generate_orders_dataset(
        supplied_orders_path=supplied,
        output_orders_path=run_b_orders,
        output_shipments_path=run_b_shipments,
        seed=DEFAULT_SEED,
    )

    assert stats_a == stats_b
    assert stats_a["total_count"] == 1004
    assert run_a_orders.read_text(encoding="utf-8") == run_b_orders.read_text(
        encoding="utf-8"
    )
    assert run_a_shipments.read_text(encoding="utf-8") == run_b_shipments.read_text(
        encoding="utf-8"
    )
    assert stats_a["packed"] > 0
    assert stats_a["shipped"] > 0
    assert stats_a["delivered"] > 0
    assert stats_a["returned"] > 0


def test_search_by_phone_order_id_awb_and_newest_first() -> None:
    settings = get_settings()
    repo = load_orderflow_repository(
        orders_csv_path=settings.orders_csv_path,
        tickets_csv_path=settings.tickets_csv_path,
        shipment_events_csv_path=settings.shipment_events_csv_path,
        supplied_orders_csv_path=settings.supplied_orders_csv_path,
    )
    ref_time = datetime(2026, 12, 13, 18, 0, 0)

    # Search by phone (Asha R has DB10233 Nov 25 and DB10231 Nov 20)
    by_phone = search_orders(repo, "9876500011", reference_time=ref_time)
    assert by_phone.matched_via == "phone"
    assert [item.order.order_id for item in by_phone.orders] == ["DB10233", "DB10231"]

    # Search by exact order ID (case-insensitive) shows all customer orders newest-first
    by_id = search_orders(repo, "db10231", reference_time=ref_time)
    assert by_id.matched_via == "order_id"
    assert [item.order.order_id for item in by_id.orders] == ["DB10233", "DB10231"]
    assert by_id.orders[0].direct_match is False
    assert by_id.orders[1].direct_match is True

    # Search by AWB (case-insensitive)
    by_awb = search_orders(repo, "bd772110", reference_time=ref_time)
    assert by_awb.matched_via == "awb"
    assert [item.order.order_id for item in by_awb.orders] == ["DB10232"]

    # Partial search by phone suffix across full dataset (sorted newest-first)
    partial_broad = search_orders(repo, "0033", reference_time=ref_time)
    assert "DB10234" in [item.order.order_id for item in partial_broad.orders]
    created_dates = [item.order.created_at for item in partial_broad.orders]
    assert created_dates == sorted(created_dates, reverse=True)

    # More specific partial phone suffix
    partial_specific = search_orders(repo, "6500033", reference_time=ref_time)
    assert [item.order.order_id for item in partial_specific.orders] == ["DB10234"]

    # Latest order selection for ticket customers
    assert repo.get_latest_order_for_phone("9876500011").order_id == "DB10233"  # type: ignore[union-attr]
    assert repo.get_latest_order_for_phone("9876500033").order_id == "DB10234"  # type: ignore[union-attr]


def test_delayed_shipment_flag_boundaries_and_missing_shipped_at() -> None:
    ref_time = datetime(2026, 12, 13, 18, 0, 0)

    # Supplied shipped order has NO shipped_at -> must NEVER show false delay from created_at
    supplied_shipped = OrderRecord(
        order_id="DB10231",
        customer_phone="9876500011",
        customer_name="Asha R",
        created_at=datetime(2026, 11, 20, 10, 12, 0),
        status="shipped",
        courier="Delhivery",
        awb="DL883201",
        pincode="560034",
        items="Cold Brew 6-pack x1",
        total=540,
        source="supplied",
        shipped_at=None,
    )
    supplied_delay = evaluate_shipment_delay(supplied_shipped, ref_time)
    assert supplied_delay.is_delayed is False
    assert supplied_delay.delay_status == "missing_ship_date"

    # Exactly 7 days -> NOT delayed
    exact_7d = OrderRecord(
        order_id="DB20901",
        customer_phone="9111111111",
        customer_name="Test A",
        created_at=ref_time - timedelta(days=8),
        status="shipped",
        courier="Delhivery",
        awb="DL900001",
        pincode="560034",
        items="Cold Brew 6-pack x1",
        total=540,
        source="generated",
        shipped_at=ref_time - timedelta(days=7),
    )
    assert evaluate_shipment_delay(exact_7d, ref_time).is_delayed is False

    # 7 days + 1 second -> delayed
    over_7d = OrderRecord(
        order_id="DB20902",
        customer_phone="9111111112",
        customer_name="Test B",
        created_at=ref_time - timedelta(days=9),
        status="shipped",
        courier="Delhivery",
        awb="DL900002",
        pincode="560034",
        items="Cold Brew 6-pack x1",
        total=540,
        source="generated",
        shipped_at=ref_time - timedelta(days=7, seconds=1),
    )
    over_delay = evaluate_shipment_delay(over_7d, ref_time)
    assert over_delay.is_delayed is True
    assert over_delay.delay_status == "delayed"

    # Delivered > 7 days ago -> NOT delayed
    delivered_old = OrderRecord(
        order_id="DB20903",
        customer_phone="9111111113",
        customer_name="Test C",
        created_at=ref_time - timedelta(days=20),
        status="delivered",
        courier="BlueDart",
        awb="BD900003",
        pincode="400050",
        items="Beans 250g x2",
        total=798,
        source="generated",
        shipped_at=ref_time - timedelta(days=18),
    )
    assert evaluate_shipment_delay(delivered_old, ref_time).is_delayed is False


def test_multiple_open_ticket_detection_and_csv_resilience(tmp_path: Path) -> None:
    assert has_multiple_open_tickets(0) is False
    assert has_multiple_open_tickets(1) is False
    assert has_multiple_open_tickets(2) is True

    orders_csv = tmp_path / "orders.csv"
    orders_csv.write_text(
        "order_id,customer_phone,customer_name,created_at,status,courier,awb,pincode,items,total\n"
        "DB10231,9876500011,Asha R,2026-11-20T10:12:00,shipped,Delhivery,DL883201,560034,\"Cold Brew 6-pack x1\",540\n"
        "DB10231,9876500011,Asha R,2026-11-20T10:12:00,shipped,Delhivery,DL883201,560034,\"Dup\",540\n"
        "DBBAD1,9876500099,Bad Row,not-a-date,unknown,,,560034,\"Bad\",abc\n",
        encoding="utf-8",
    )

    tickets_csv = tmp_path / "tickets.csv"
    tickets_csv.write_text(
        "ticket_id,customer_phone,created_at,channel,message,status\n"
        "T501,9876500011,2026-11-26T11:00:00,whatsapp,\"where is my order??\",open\n"
        "T502,9876500011,2026-11-27T11:00:00,email,\"still waiting\",open\n"
        "T503,9876500022,2026-11-28T11:00:00,email,\"resolved\",closed\n"
        "T504,9876500022,2026-11-29T11:00:00,whatsapp,\"new question\",open\n",
        encoding="utf-8",
    )

    # Even if a shipment file tried to add shipped_at for supplied DB10231, loader ignores it.
    shipments_csv = tmp_path / "shipments.csv"
    shipments_csv.write_text(
        "order_id,shipped_at,source\n"
        "DB10231,2026-11-21T10:00:00,generated\n",
        encoding="utf-8",
    )

    repo = load_orderflow_repository(
        orders_csv_path=orders_csv,
        tickets_csv_path=tickets_csv,
        shipment_events_csv_path=shipments_csv,
    )

    assert len(repo.all_orders_newest_first) == 1
    assert len(repo.skipped_order_rows) == 2
    assert repo.orders_by_id["DB10231"].shipped_at is None
    assert repo.open_ticket_count_by_phone["9876500011"] == 2
    assert has_multiple_open_tickets(repo.open_ticket_count_by_phone["9876500011"]) is True
    assert repo.open_ticket_count_by_phone["9876500022"] == 1
    assert has_multiple_open_tickets(repo.open_ticket_count_by_phone["9876500022"]) is False


def test_suggested_replies_cover_all_four_statuses_without_fabricating_tracking() -> None:
    ref_time = datetime(2026, 12, 13, 18, 0, 0)

    packed = OrderRecord(
        order_id="DB10233",
        customer_phone="9876500011",
        customer_name="Asha R",
        created_at=datetime(2026, 11, 25, 9, 5, 0),
        status="packed",
        courier="",
        awb="",
        pincode="560034",
        items="Instant Coffee x3",
        total=747,
        source="supplied",
    )
    packed_reply = generate_suggested_reply(packed, evaluate_shipment_delay(packed, ref_time))
    assert "packed" in packed_reply.lower()
    assert "DB10233" in packed_reply
    assert "DL" not in packed_reply

    shipped_delayed = OrderRecord(
        order_id="DB20099",
        customer_phone="9000000001",
        customer_name="Priya N",
        created_at=ref_time - timedelta(days=11),
        status="shipped",
        courier="Delhivery",
        awb="DL998877",
        pincode="560034",
        items="Cold Brew 6-pack x1",
        total=540,
        source="generated",
        shipped_at=ref_time - timedelta(days=10),
    )
    shipped_reply = generate_suggested_reply(
        shipped_delayed, evaluate_shipment_delay(shipped_delayed, ref_time)
    )
    assert "Delhivery" in shipped_reply
    assert "DL998877" in shipped_reply
    assert "over 7 days" in shipped_reply.lower()

    delivered = OrderRecord(
        order_id="DB10232",
        customer_phone="9876500022",
        customer_name="Rohit K",
        created_at=datetime(2026, 11, 21, 14, 40, 0),
        status="delivered",
        courier="BlueDart",
        awb="BD772110",
        pincode="400050",
        items="Beans 250g x2",
        total=798,
        source="supplied",
    )
    delivered_reply = generate_suggested_reply(
        delivered, evaluate_shipment_delay(delivered, ref_time)
    )
    assert "delivered" in delivered_reply.lower()
    assert "BD772110" in delivered_reply

    returned = OrderRecord(
        order_id="DB10234",
        customer_phone="9876500033",
        customer_name="Meera S",
        created_at=datetime(2026, 11, 18, 18, 22, 0),
        status="returned",
        courier="Delhivery",
        awb="DL883355",
        pincode="110017",
        items="Cold Brew 6-pack x1",
        total=540,
        source="supplied",
    )
    returned_reply = generate_suggested_reply(
        returned, evaluate_shipment_delay(returned, ref_time)
    )
    assert "returned" in returned_reply.lower()
    assert "₹540" in returned_reply


def test_orderflow_api_endpoints_end_to_end() -> None:
    app = create_app(get_settings())
    client = TestClient(app)

    overview = client.get("/api/orderflow/overview?as_of=2026-12-13T18:00:00")
    assert overview.status_code == 200
    ov_data = overview.json()
    assert ov_data["total_orders"] == 1004
    assert ov_data["supplied_orders"] == 4
    assert ov_data["generated_orders"] == 1000
    assert ov_data["open_tickets"] == 2
    assert ov_data["delayed_shipments"] > 0

    search_res = client.get("/api/orderflow/search?q=9876500011&as_of=2026-12-13T18:00:00")
    assert search_res.status_code == 200
    s_data = search_res.json()
    assert [o["order_id"] for o in s_data["orders"]] == ["DB10233", "DB10231"]
    assert s_data["orders"][1]["delay"]["is_delayed"] is False
    assert s_data["orders"][1]["delay"]["delay_status"] == "missing_ship_date"

    tickets_res = client.get("/api/orderflow/tickets?status=open&as_of=2026-12-13T18:00:00")
    assert tickets_res.status_code == 200
    t_data = tickets_res.json()
    assert t_data["total_tickets"] == 2
    by_ticket = {item["ticket"]["ticket_id"]: item for item in t_data["tickets"]}
    assert by_ticket["T501"]["latest_order"]["order_id"] == "DB10233"
    assert "packed" in by_ticket["T501"]["suggested_reply"].lower()
    assert by_ticket["T502"]["latest_order"]["order_id"] == "DB10234"
    assert "returned" in by_ticket["T502"]["suggested_reply"].lower()

    reply_res = client.post(
        "/api/orderflow/suggested-reply",
        json={"order_id": "DB10232"},
    )
    assert reply_res.status_code == 200
    assert "delivered" in reply_res.json()["suggested_reply"].lower()

    missing_res = client.post(
        "/api/orderflow/suggested-reply",
        json={"order_id": "DB99999"},
    )
    assert missing_res.status_code == 404
