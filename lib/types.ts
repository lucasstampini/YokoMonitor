export type SiteStatus = "up" | "down" | "unknown";

export interface Site {
  id: string;
  name: string;
  url: string;
  active: boolean;
  status: SiteStatus;
  consecutive_fails: number;
  last_checked_at: string | null;
  last_status_change_at: string | null;
  created_at: string;
}

export interface Check {
  id: number;
  site_id: string;
  ok: boolean;
  status_code: number | null;
  response_time_ms: number | null;
  error: string | null;
  checked_at: string;
}
