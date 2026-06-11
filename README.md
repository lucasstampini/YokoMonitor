# YokoMonitor

Monitoramento de uptime dos sites da YokoTech. Verifica a cada 5 minutos (via cron-job.org) e envia email pelo Resend quando um site cai ou volta.

**Produção:** https://monitor-seven-smoky.vercel.app

## Stack

- Next.js 14 (App Router) + TypeScript + Tailwind — Vercel Hobby
- Supabase (Postgres) — sites e histórico de checks
- Resend — emails de alerta
- cron-job.org — gatilho externo a cada 5 min

## Setup

1. **Supabase:** criar projeto e rodar `supabase/schema.sql` no SQL Editor (cria tabelas + seed dos 3 sites).
2. **Env:** copiar `.env.local.example` para `.env.local` e preencher.
3. **Rodar local:**

```bash
npm install
npm run dev
```

4. **Testar a rota de check:**

```bash
curl -H "Authorization: Bearer $CRON_SECRET" http://localhost:3000/api/cron/check
```

Sem o Bearer correto → 401.

## Deploy

1. Deploy no Vercel (Hobby) com todas as env vars do `.env.local.example`.
2. **Resend:** verificar domínio `yokotech.com.br` e criar API key.
3. **cron-job.org:** criar job chamando `https://{app}.vercel.app/api/cron/check` a cada 5 min com header `Authorization: Bearer {CRON_SECRET}` e timeout de 30s.

> Não usar Vercel Cron — no plano Hobby roda no máximo 1x/dia.

## Comportamento de alerta

- Site só é marcado `down` após **2 falhas consecutivas** (~10 min) → 1 email de queda.
- Quando volta → 1 email de recuperação com o tempo total fora do ar.
- 1 falha isolada não gera email.
