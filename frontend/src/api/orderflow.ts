import { fetchJson } from "./client";

export type OrderStatus = "packed" | "shipped" | "delivered" | "returned";

export interface OrderDelayInfo {
  is_delayed: boolean;
  delay_status: string;
  days_since_shipped: number | null;
  note: string;
}

export interface OrderRecord {
  order_id: string;
  customer_phone: string;
  customer_name: string;
  created_at: string;
  status: OrderStatus;
  courier: string;
  awb: string;
  pincode: string;
  items: string;
  total: number;
  source: "supplied" | "generated";
  shipped_at: string | null;
  direct_match: boolean;
  delay: OrderDelayInfo;
}

export interface CustomerSummary {
  customer_phone: string;
  customer_name: string;
  order_count: number;
  open_ticket_count: number;
  has_multiple_open_tickets: boolean;
  has_delayed_order: boolean;
}

export interface TicketItem {
  ticket_id: string;
  customer_phone: string;
  created_at: string;
  channel: string;
  message: string;
  status: string;
}

export interface TicketWorkflowItem {
  ticket: TicketItem;
  open_ticket_count: number;
  has_multiple_open_tickets: boolean;
  customer_order_count: number;
  latest_order: OrderRecord | null;
  suggested_reply: string | null;
}

export interface OrderSearchResponse {
  query: string;
  matched_via: string;
  total_matches: number;
  truncated: boolean;
  reference_time: string;
  orders: OrderRecord[];
  customers: CustomerSummary[];
  tickets: TicketWorkflowItem[];
}

export interface TicketsResponse {
  reference_time: string;
  total_tickets: number;
  tickets: TicketWorkflowItem[];
}

export interface OrderFlowOverview {
  reference_time: string;
  total_orders: number;
  supplied_orders: number;
  generated_orders: number;
  open_tickets: number;
  delayed_shipments: number;
  multi_open_ticket_customers: number;
  status_counts: Record<string, number>;
  sample_delayed_order_id: string | null;
  data_limitation_note: string;
}

export interface SuggestedReplyResponse {
  order_id: string;
  status: string;
  delay: OrderDelayInfo;
  suggested_reply: string;
}

export function fetchOrderFlowOverview(
  signal?: AbortSignal,
): Promise<OrderFlowOverview> {
  return fetchJson<OrderFlowOverview>("/api/orderflow/overview", { signal });
}

export function searchOrderFlow(
  query: string,
  signal?: AbortSignal,
): Promise<OrderSearchResponse> {
  const params = new URLSearchParams({ q: query });
  return fetchJson<OrderSearchResponse>(
    `/api/orderflow/search?${params.toString()}`,
    { signal },
  );
}

export function fetchOrderFlowTickets(
  status = "open",
  signal?: AbortSignal,
): Promise<TicketsResponse> {
  const params = new URLSearchParams({ status });
  return fetchJson<TicketsResponse>(
    `/api/orderflow/tickets?${params.toString()}`,
    { signal },
  );
}

export function fetchSuggestedReplyForOrder(
  orderId: string,
  signal?: AbortSignal,
): Promise<SuggestedReplyResponse> {
  return fetchJson<SuggestedReplyResponse>("/api/orderflow/suggested-reply", {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({ order_id: orderId }),
    signal,
  });
}
