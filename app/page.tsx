import { createAdminClient } from "@/lib/supabase";
import type { Site } from "@/lib/types";
import SiteRow, { type SiteStats } from "@/components/SiteRow";
import AddSiteForm from "@/components/AddSiteForm";
import AutoRefresh from "@/components/AutoRefresh";

export const dynamic = "force-dynamic";

const HISTORY_SLOTS = 40;

interface CheckSlice {
  site_id: string;
  ok: boolean;
  response_time_ms: number | null;
  checked_at: string;
}

function buildStats(siteId: string, checks: CheckSlice[]): SiteStats {
  // checks chegam ordenados do mais recente para o mais antigo
  const own = checks.filter((c) => c.site_id === siteId);
  if (own.length === 0) {
    return { uptime24h: null, lastResponseMs: null, history: [] };
  }
  const okCount = own.filter((c) => c.ok).length;
  const uptime = Math.round((okCount / own.length) * 1000) / 10;
  return {
    uptime24h: uptime,
    lastResponseMs: own[0].response_time_ms,
    history: own
      .slice(0, HISTORY_SLOTS)
      .reverse()
      .map((c) => ({ ok: c.ok })),
  };
}

export default async function Dashboard() {
  const supabase = createAdminClient();

  const since = new Date(Date.now() - 24 * 3600 * 1000).toISOString();
  const [sitesRes, checksRes] = await Promise.all([
    supabase.from("sites").select("*").order("created_at", { ascending: true }),
    supabase
      .from("checks")
      .select("site_id, ok, response_time_ms, checked_at")
      .gte("checked_at", since)
      .order("checked_at", { ascending: false }),
  ]);

  const sites = (sitesRes.data ?? []) as Site[];
  const checks = (checksRes.data ?? []) as CheckSlice[];

  const activeSites = sites.filter((s) => s.active);
  const upCount = activeSites.filter((s) => s.status === "up").length;
  const downCount = activeSites.filter((s) => s.status === "down").length;
  const allUp = downCount === 0 && activeSites.length > 0;

  return (
    <main className="mx-auto max-w-4xl px-5 py-12 sm:py-16">
      <AutoRefresh />

      <header className="rise mb-10">
        <div className="mb-1 flex items-center gap-3">
          <span className="font-mono text-[11px] uppercase tracking-[0.3em] text-blue-bright">
            YokoTech
          </span>
          <span className="h-px flex-1 bg-gradient-to-r from-blue/60 to-transparent" />
        </div>
        <h1 className="text-3xl font-semibold tracking-tight text-white">
          Yoko<span className="text-blue-bright">Monitor</span>
        </h1>
        <p className="mt-3 font-mono text-sm">
          {activeSites.length === 0 ? (
            <span className="text-idle">nenhum site monitorado</span>
          ) : allUp ? (
            <span className="text-up">
              ● todos os sistemas operacionais — {upCount}/{activeSites.length} no ar
            </span>
          ) : (
            <span className="text-down">
              ● {downCount} {downCount === 1 ? "site fora" : "sites fora"} do ar —{" "}
              {upCount}/{activeSites.length} no ar
            </span>
          )}
        </p>
      </header>

      <ul className="space-y-3">
        {sites.map((site, i) => (
          <SiteRow
            key={site.id}
            site={site}
            stats={buildStats(site.id, checks)}
            index={i}
          />
        ))}
        {sites.length === 0 && (
          <li className="rounded-lg border border-dashed border-white/10 px-5 py-10 text-center font-mono text-sm text-idle">
            Nenhum site cadastrado. Adicione o primeiro abaixo.
          </li>
        )}
      </ul>

      <section className="rise mt-10 rounded-lg border border-white/[0.07] bg-navy/20 p-5">
        <h2 className="mb-4 font-mono text-[11px] uppercase tracking-[0.25em] text-idle">
          Adicionar site
        </h2>
        <AddSiteForm />
      </section>

      <footer className="mt-12 flex items-center justify-between font-mono text-[11px] text-idle/70">
        <span>verificação a cada 5 min · atualização automática a cada 60s</span>
        <span>yokotech.com.br</span>
      </footer>
    </main>
  );
}
