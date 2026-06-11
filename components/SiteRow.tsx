"use client";

import { useState, useTransition } from "react";
import { deleteSite, toggleSite } from "@/app/actions";
import RelativeTime from "@/components/RelativeTime";
import type { Site } from "@/lib/types";

export interface SiteStats {
  uptime24h: number | null; // 0–100
  lastResponseMs: number | null;
  history: { ok: boolean }[]; // mais antigo → mais recente
}

function StatusDot({ status, active }: { status: Site["status"]; active: boolean }) {
  if (!active) {
    return <span className="relative block h-2.5 w-2.5 rounded-full border border-idle" />;
  }
  const color =
    status === "up" ? "bg-up dot-up" : status === "down" ? "bg-down" : "bg-idle";
  return <span className={`relative block h-2.5 w-2.5 rounded-full ${color}`} />;
}

export default function SiteRow({
  site,
  stats,
  index,
}: {
  site: Site;
  stats: SiteStats;
  index: number;
}) {
  const [confirming, setConfirming] = useState(false);
  const [isPending, startTransition] = useTransition();

  const statusLabel = !site.active
    ? "pausado"
    : site.status === "up"
      ? "no ar"
      : site.status === "down"
        ? "fora do ar"
        : "aguardando";

  const railColor = !site.active
    ? "bg-idle/30"
    : site.status === "up"
      ? "bg-up"
      : site.status === "down"
        ? "bg-down"
        : "bg-idle";

  return (
    <li
      className={`rise group relative overflow-hidden rounded-lg border border-white/[0.07] bg-navy/30 transition-colors hover:border-blue-bright/40 ${
        !site.active ? "opacity-55" : ""
      } ${isPending ? "pointer-events-none opacity-40" : ""}`}
      style={{ animationDelay: `${index * 60}ms` }}
    >
      <span className={`absolute inset-y-0 left-0 w-[3px] ${railColor}`} />
      <div className="flex flex-wrap items-center gap-x-6 gap-y-3 px-5 py-4 pl-6">
        <div className="flex min-w-0 flex-1 items-center gap-3.5" style={{ minWidth: "200px" }}>
          <StatusDot status={site.status} active={site.active} />
          <div className="min-w-0">
            <div className="flex items-baseline gap-2.5">
              <h2 className="truncate font-medium text-[15px] text-white">{site.name}</h2>
              <span
                className={`font-mono text-[11px] uppercase tracking-wider ${
                  !site.active
                    ? "text-idle"
                    : site.status === "up"
                      ? "text-up"
                      : site.status === "down"
                        ? "text-down"
                        : "text-idle"
                }`}
              >
                {statusLabel}
              </span>
            </div>
            <a
              href={site.url}
              target="_blank"
              rel="noopener noreferrer"
              className="block truncate font-mono text-xs text-idle transition-colors hover:text-blue-bright"
            >
              {site.url.replace(/^https?:\/\//, "")}
            </a>
          </div>
        </div>

        {/* histórico 24h */}
        <div className="hidden h-6 items-end gap-[2px] sm:flex" title="Últimas 24h">
          {stats.history.length === 0 ? (
            <span className="font-mono text-[11px] text-idle/60">sem dados</span>
          ) : (
            stats.history.map((c, i) => (
              <span
                key={i}
                className={`w-[3px] rounded-sm ${c.ok ? "h-5 bg-up/70" : "h-5 bg-down"}`}
              />
            ))
          )}
        </div>

        <div className="flex items-center gap-6 font-mono text-xs">
          <div className="w-16 text-right">
            <div className="text-[10px] uppercase tracking-wider text-idle">uptime 24h</div>
            <div className={stats.uptime24h != null && stats.uptime24h < 100 ? "text-white" : "text-up"}>
              {stats.uptime24h != null ? `${stats.uptime24h}%` : "—"}
            </div>
          </div>
          <div className="w-16 text-right">
            <div className="text-[10px] uppercase tracking-wider text-idle">resposta</div>
            <div className="text-white">
              {stats.lastResponseMs != null ? `${stats.lastResponseMs}ms` : "—"}
            </div>
          </div>
          <div className="w-20 text-right">
            <div className="text-[10px] uppercase tracking-wider text-idle">check</div>
            <div className="text-white">
              <RelativeTime iso={site.last_checked_at} />
            </div>
          </div>
        </div>

        <div className="flex items-center gap-2">
          {/* pausar / retomar */}
          <button
            onClick={() => startTransition(() => toggleSite(site.id, !site.active))}
            title={site.active ? "Pausar monitoramento" : "Retomar monitoramento"}
            className={`relative h-5 w-9 rounded-full border transition-colors ${
              site.active
                ? "border-blue-bright/60 bg-blue"
                : "border-white/15 bg-white/5"
            }`}
          >
            <span
              className={`absolute top-[3px] h-3 w-3 rounded-full bg-white transition-all ${
                site.active ? "left-[19px]" : "left-[3px]"
              }`}
            />
          </button>

          {/* remover (confirmação em 2 cliques) */}
          {confirming ? (
            <button
              onClick={() => startTransition(() => deleteSite(site.id))}
              onBlur={() => setConfirming(false)}
              autoFocus
              className="rounded border border-down/60 bg-down/15 px-2.5 py-1 font-mono text-[11px] uppercase tracking-wider text-down transition-colors hover:bg-down/30"
            >
              confirmar?
            </button>
          ) : (
            <button
              onClick={() => setConfirming(true)}
              title="Remover site"
              className="rounded border border-transparent px-2.5 py-1 font-mono text-[11px] uppercase tracking-wider text-idle opacity-0 transition-all hover:border-down/40 hover:text-down focus:opacity-100 group-hover:opacity-100"
            >
              remover
            </button>
          )}
        </div>
      </div>
    </li>
  );
}
