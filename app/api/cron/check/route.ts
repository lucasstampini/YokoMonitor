import { NextRequest, NextResponse } from "next/server";
import { createAdminClient } from "@/lib/supabase";
import { sendDownEmail, sendRecoveryEmail } from "@/lib/email";
import type { Site } from "@/lib/types";

export const dynamic = "force-dynamic";
export const maxDuration = 60;

interface CheckResult {
  ok: boolean;
  statusCode: number | null;
  responseTimeMs: number;
  error: string | null;
}

async function checkSite(url: string): Promise<CheckResult> {
  const start = performance.now();
  try {
    const res = await fetch(url, {
      method: "GET",
      redirect: "follow",
      signal: AbortSignal.timeout(10_000),
      headers: { "User-Agent": "YokoMonitor/1.0" },
      cache: "no-store",
    });
    return {
      ok: res.status >= 200 && res.status < 400,
      statusCode: res.status,
      responseTimeMs: Math.round(performance.now() - start),
      error: null,
    };
  } catch (e) {
    const msg =
      e instanceof Error
        ? e.name === "TimeoutError"
          ? "timeout (10s)"
          : e.message
        : String(e);
    return {
      ok: false,
      statusCode: null,
      responseTimeMs: Math.round(performance.now() - start),
      error: msg,
    };
  }
}

export async function GET(req: NextRequest) {
  if (req.headers.get("authorization") !== `Bearer ${process.env.CRON_SECRET}`) {
    return NextResponse.json({ error: "unauthorized" }, { status: 401 });
  }

  const started = performance.now();
  const supabase = createAdminClient();

  const { data: sites, error: sitesError } = await supabase
    .from("sites")
    .select("*")
    .eq("active", true);

  if (sitesError) {
    return NextResponse.json({ error: sitesError.message }, { status: 500 });
  }

  const now = new Date().toISOString();
  const down: string[] = [];

  const results = await Promise.allSettled(
    (sites as Site[]).map(async (site) => {
      const result = await checkSite(site.url);

      await supabase.from("checks").insert({
        site_id: site.id,
        ok: result.ok,
        status_code: result.statusCode,
        response_time_ms: result.responseTimeMs,
        error: result.error,
      });

      // Máquina de estados (anti-spam / anti-falso-positivo)
      const update: Partial<Site> = { last_checked_at: now };

      if (result.ok) {
        update.consecutive_fails = 0;
        if (site.status === "down") {
          update.status = "up";
          update.last_status_change_at = now;
          const downtimeMs = site.last_status_change_at
            ? Date.now() - new Date(site.last_status_change_at).getTime()
            : null;
          await sendRecoveryEmail(site.name, site.url, downtimeMs);
        } else if (site.status === "unknown") {
          update.status = "up";
          update.last_status_change_at = now;
        }
      } else {
        const fails = site.consecutive_fails + 1;
        update.consecutive_fails = fails;
        if (site.status !== "down" && fails >= 2) {
          update.status = "down";
          update.last_status_change_at = now;
          await sendDownEmail(site.name, site.url, result.statusCode, result.error);
        }
        if (!result.ok) down.push(site.name);
      }

      await supabase.from("sites").update(update).eq("id", site.id);
      return result;
    })
  );

  // Limpeza diária: mantém 30 dias de histórico (roda na janela 03:00–03:05 UTC)
  const nowDate = new Date();
  if (nowDate.getUTCHours() === 3 && nowDate.getUTCMinutes() < 5) {
    const cutoff = new Date(Date.now() - 30 * 24 * 3600 * 1000).toISOString();
    await supabase.from("checks").delete().lt("checked_at", cutoff);
  }

  const failed = results.filter((r) => r.status === "rejected");
  if (failed.length > 0) {
    console.error("Checks rejeitados:", failed);
  }

  return NextResponse.json({
    checked: sites.length,
    down,
    duration_ms: Math.round(performance.now() - started),
  });
}
