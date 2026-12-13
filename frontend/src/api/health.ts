import { fetchJson } from "./client";

export interface HealthStatus {
  status: string;
  service: string;
  version: string;
  environment: string;
}

export function fetchHealth(signal?: AbortSignal): Promise<HealthStatus> {
  return fetchJson<HealthStatus>("/api/health", { signal });
}
