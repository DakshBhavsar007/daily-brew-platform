"""
Reproducible sample order dataset generator for OrderFlow (Part C).

Preserves the exact supplied rows from data/supplied/orders.csv and appends
1,000 generated orders (DB20001..DB21000) to data/orders.csv using a fixed seed.
Generated shipment timestamps are stored separately in
data/generated/shipment_events.csv so supplied records remain untouched without
invented shipped_at values.

Usage (from backend/):
  uv run python -m app.services.orderflow.seed_orders
"""

from __future__ import annotations

import csv
import random
from dataclasses import dataclass
from datetime import datetime, timedelta
from pathlib import Path

DEFAULT_SEED = 20261213
GENERATED_ORDER_COUNT = 1000
BASE_DATE = datetime(2026, 12, 13, 18, 0, 0)

SUPPLIED_ORDER_COLUMNS = [
    "order_id",
    "customer_phone",
    "customer_name",
    "created_at",
    "status",
    "courier",
    "awb",
    "pincode",
    "items",
    "total",
]

_FIRST_NAMES = (
    "Aarav", "Aditi", "Akash", "Ananya", "Arjun", "Bhavna", "Chirag", "Deepak",
    "Divya", "Gaurav", "Harsh", "Ishita", "Karan", "Kavya", "Manish", "Megha",
    "Neha", "Nikhil", "Pooja", "Pranav", "Priya", "Rahul", "Rhea", "Rohan",
    "Sakshi", "Sanjay", "Shreya", "Siddharth", "Sneha", "Tanvi", "Varun", "Vikram",
)

_LAST_INITIALS = (
    "A", "B", "C", "D", "G", "I", "J", "K", "M", "N", "P", "R", "S", "T", "V",
)

_PINCODES = (
    "560034", "560001", "560038", "400050", "400001", "400076",
    "110017", "110001", "110048", "500081", "500033", "600040",
    "600004", "411001", "411014", "700019", "380015", "302001",
    "682016", "201301",
)

_CATALOG_BUNDLES: tuple[tuple[str, int], ...] = (
    ("Cold Brew 6-pack x1", 540),
    ("Cold Brew 6-pack x2", 1080),
    ("Beans 250g x1", 399),
    ("Beans 250g x2", 798),
    ("Instant Coffee x1", 249),
    ("Instant Coffee x2", 498),
    ("Instant Coffee x3", 747),
    ("Cold Brew 6-pack x1, Instant Coffee x1", 789),
    ("Beans 250g x1, Instant Coffee x1", 648),
)

_COURIERS: tuple[tuple[str, str], ...] = (
    ("Delhivery", "DL"),
    ("BlueDart", "BD"),
    ("Xpressbees", "XB"),
    ("Ecom Express", "EE"),
)


@dataclass(frozen=True)
class CustomerProfile:
    phone: str
    name: str
    pincode: str


def _generate_customer_pool(
    rng: random.Random,
    *,
    count: int,
    reserved_phones: set[str],
) -> list[CustomerProfile]:
    profiles: list[CustomerProfile] = []
    used_phones = set(reserved_phones)
    prefixes = ("6", "7", "8", "9")

    while len(profiles) < count:
        phone = rng.choice(prefixes) + "".join(str(rng.randint(0, 9)) for _ in range(9))
        if phone in used_phones:
            continue
        used_phones.add(phone)
        name = f"{rng.choice(_FIRST_NAMES)} {rng.choice(_LAST_INITIALS)}"
        pincode = rng.choice(_PINCODES)
        profiles.append(CustomerProfile(phone=phone, name=name, pincode=pincode))

    return profiles


def _generate_unique_awb(
    rng: random.Random,
    prefix: str,
    used_awbs: set[str],
) -> str:
    while True:
        code = f"{prefix}{rng.randint(100000, 999999)}"
        if code not in used_awbs:
            used_awbs.add(code)
            return code


def generate_orders_dataset(
    *,
    supplied_orders_path: Path,
    output_orders_path: Path,
    output_shipments_path: Path,
    count: int = GENERATED_ORDER_COUNT,
    seed: int = DEFAULT_SEED,
    reference_now: datetime = BASE_DATE,
) -> dict[str, int]:
    """Read supplied rows untouched and write supplied + generated CSV outputs."""
    with supplied_orders_path.open("r", encoding="utf-8", newline="") as f:
        reader = csv.DictReader(f)
        if list(reader.fieldnames or []) != SUPPLIED_ORDER_COLUMNS:
            raise ValueError(
                f"Supplied orders columns mismatch: expected {SUPPLIED_ORDER_COLUMNS}, got {reader.fieldnames}"
            )
        supplied_rows = list(reader)

    reserved_phones = {row["customer_phone"] for row in supplied_rows}
    used_awbs = {row["awb"] for row in supplied_rows if row.get("awb")}

    rng = random.Random(seed)
    customer_pool = _generate_customer_pool(
        rng,
        count=420,
        reserved_phones=reserved_phones,
    )

    generated_rows: list[dict[str, str]] = []
    shipment_rows: list[dict[str, str]] = []
    status_counts = {"packed": 0, "shipped": 0, "delivered": 0, "returned": 0}

    for i in range(count):
        order_id = f"DB{20001 + i}"
        customer = rng.choice(customer_pool)
        items, total = rng.choice(_CATALOG_BUNDLES)

        # Deterministic mix ensuring realistic volumes and explicit >7d delayed shipped cases.
        roll = rng.random()
        if roll < 0.56:
            status = "delivered"
        elif roll < 0.74:
            status = "shipped"
        elif roll < 0.91:
            status = "packed"
        else:
            status = "returned"

        status_counts[status] += 1

        if status == "packed":
            days_ago = rng.randint(0, 3)
            created_dt = reference_now - timedelta(
                days=days_ago,
                hours=rng.randint(0, 20),
                minutes=rng.randint(0, 59),
            )
            courier = ""
            awb = ""
        elif status == "shipped":
            # Roughly 35% of shipped orders are >7 days old to provide realistic delayed cases.
            if rng.random() < 0.35:
                shipped_days_ago = rng.randint(8, 16)
            else:
                shipped_days_ago = rng.randint(1, 6)
            shipped_dt = reference_now - timedelta(
                days=shipped_days_ago,
                hours=rng.randint(1, 18),
                minutes=rng.randint(0, 59),
            )
            created_dt = shipped_dt - timedelta(hours=rng.randint(8, 36))
            courier, prefix = rng.choice(_COURIERS)
            awb = _generate_unique_awb(rng, prefix, used_awbs)
            shipment_rows.append(
                {
                    "order_id": order_id,
                    "shipped_at": shipped_dt.isoformat(timespec="seconds"),
                    "source": "generated",
                }
            )
        else:
            # delivered or returned
            shipped_days_ago = rng.randint(5, 30)
            shipped_dt = reference_now - timedelta(
                days=shipped_days_ago,
                hours=rng.randint(1, 18),
                minutes=rng.randint(0, 59),
            )
            created_dt = shipped_dt - timedelta(hours=rng.randint(10, 40))
            courier, prefix = rng.choice(_COURIERS)
            awb = _generate_unique_awb(rng, prefix, used_awbs)
            shipment_rows.append(
                {
                    "order_id": order_id,
                    "shipped_at": shipped_dt.isoformat(timespec="seconds"),
                    "source": "generated",
                }
            )

        generated_rows.append(
            {
                "order_id": order_id,
                "customer_phone": customer.phone,
                "customer_name": customer.name,
                "created_at": created_dt.isoformat(timespec="seconds"),
                "status": status,
                "courier": courier,
                "awb": awb,
                "pincode": customer.pincode,
                "items": items,
                "total": str(total),
            }
        )

    output_orders_path.parent.mkdir(parents=True, exist_ok=True)
    with output_orders_path.open("w", encoding="utf-8", newline="") as f:
        writer = csv.DictWriter(f, fieldnames=SUPPLIED_ORDER_COLUMNS)
        writer.writeheader()
        writer.writerows(supplied_rows)
        writer.writerows(generated_rows)

    output_shipments_path.parent.mkdir(parents=True, exist_ok=True)
    with output_shipments_path.open("w", encoding="utf-8", newline="") as f:
        writer = csv.DictWriter(f, fieldnames=["order_id", "shipped_at", "source"])
        writer.writeheader()
        writer.writerows(shipment_rows)

    return {
        "supplied_count": len(supplied_rows),
        "generated_count": len(generated_rows),
        "total_count": len(supplied_rows) + len(generated_rows),
        "shipment_events_count": len(shipment_rows),
        **status_counts,
    }


def main() -> int:
    repo_root = Path(__file__).resolve().parents[4]
    stats = generate_orders_dataset(
        supplied_orders_path=repo_root / "data" / "supplied" / "orders.csv",
        output_orders_path=repo_root / "data" / "orders.csv",
        output_shipments_path=repo_root / "data" / "generated" / "shipment_events.csv",
    )
    print("Generated OrderFlow dataset:", stats)
    return 0


if __name__ == "__main__":
    raise SystemExit(main())
