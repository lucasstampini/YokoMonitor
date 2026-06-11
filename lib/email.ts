import { Resend } from "resend";

function nowSaoPaulo() {
  return new Date().toLocaleString("pt-BR", {
    timeZone: "America/Sao_Paulo",
    dateStyle: "short",
    timeStyle: "medium",
  });
}

export function formatDuration(ms: number) {
  const totalMin = Math.floor(ms / 60_000);
  const d = Math.floor(totalMin / 1440);
  const h = Math.floor((totalMin % 1440) / 60);
  const m = totalMin % 60;
  const parts: string[] = [];
  if (d > 0) parts.push(`${d}d`);
  if (h > 0) parts.push(`${h}h`);
  parts.push(`${m}min`);
  return parts.join(" ");
}

function layout(accent: string, title: string, rows: [string, string][]) {
  const appUrl = process.env.NEXT_PUBLIC_APP_URL ?? "";
  const tr = rows
    .map(
      ([k, v]) => `
      <tr>
        <td style="padding:8px 16px 8px 0;color:#6b6b8f;font-size:13px;white-space:nowrap;vertical-align:top;">${k}</td>
        <td style="padding:8px 0;color:#16164a;font-size:14px;word-break:break-all;">${v}</td>
      </tr>`
    )
    .join("");
  return `
  <div style="font-family:Arial,Helvetica,sans-serif;background:#f4f4f8;padding:32px 16px;">
    <div style="max-width:520px;margin:0 auto;background:#ffffff;border-radius:8px;overflow:hidden;border:1px solid #e3e3ee;">
      <div style="background:#16164a;padding:20px 24px;">
        <div style="color:#ffffff;font-size:13px;letter-spacing:2px;text-transform:uppercase;">YokoMonitor</div>
      </div>
      <div style="padding:24px;">
        <h1 style="margin:0 0 16px;font-size:20px;color:${accent};">${title}</h1>
        <table style="border-collapse:collapse;width:100%;">${tr}</table>
        ${
          appUrl
            ? `<a href="${appUrl}" style="display:inline-block;margin-top:24px;background:#2140bc;color:#ffffff;text-decoration:none;padding:10px 20px;border-radius:6px;font-size:14px;">Abrir dashboard</a>`
            : ""
        }
      </div>
    </div>
  </div>`;
}

async function send(subject: string, html: string) {
  const apiKey = process.env.RESEND_API_KEY;
  const to = process.env.ALERT_EMAIL_TO;
  const from = process.env.ALERT_EMAIL_FROM;
  if (!apiKey || !to || !from) {
    console.error("Email não enviado: RESEND_API_KEY / ALERT_EMAIL_TO / ALERT_EMAIL_FROM ausentes");
    return;
  }
  const resend = new Resend(apiKey);
  const { error } = await resend.emails.send({
    from: `YokoMonitor <${from}>`,
    to,
    subject,
    html,
  });
  if (error) console.error("Erro Resend:", error);
}

export async function sendDownEmail(
  name: string,
  url: string,
  statusCode: number | null,
  errorMsg: string | null
) {
  const detail = statusCode
    ? `HTTP ${statusCode}`
    : errorMsg ?? "erro desconhecido";
  await send(
    `🔴 [SITE CAIU] ${name}`,
    layout("#d63333", `${name} está fora do ar`, [
      ["URL", `<a href="${url}" style="color:#2140bc;">${url}</a>`],
      ["Falha", detail],
      ["Horário", nowSaoPaulo()],
    ])
  );
}

export async function sendRecoveryEmail(
  name: string,
  url: string,
  downtimeMs: number | null
) {
  await send(
    `🟢 [SITE VOLTOU] ${name}`,
    layout("#13965f", `${name} voltou ao ar`, [
      ["URL", `<a href="${url}" style="color:#2140bc;">${url}</a>`],
      ["Tempo fora do ar", downtimeMs != null ? formatDuration(downtimeMs) : "desconhecido"],
      ["Horário", nowSaoPaulo()],
    ])
  );
}
