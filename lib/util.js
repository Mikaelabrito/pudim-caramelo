export const FUSO = "America/Sao_Paulo";

// "2026-12-02" no horário de Brasília
export function hojeSP(d = new Date()) {
  return new Intl.DateTimeFormat("en-CA", { timeZone: FUSO, year: "numeric", month: "2-digit", day: "2-digit" }).format(d);
}

export function texto(s, max = 200) {
  return String(s ?? "").replace(/[\u0000-\u001f\u007f]+/g, " ").replace(/\s+/g, " ").trim().slice(0, max);
}

export function numero(v, min = -1e7, max = 1e7) {
  const n = Number(v);
  if (!Number.isFinite(n)) return 0;
  return Math.min(max, Math.max(min, Math.round(n * 100) / 100));
}

export function enviar(res, status, dados) {
  res.status(status).setHeader("Content-Type", "application/json; charset=utf-8");
  res.end(JSON.stringify(dados));
}

export function gerarCodigo() {
  const c = "ABCDEFGHJKLMNPQRSTUVWXYZ23456789";
  let s = "";
  for (let i = 0; i < 5; i++) s += c[Math.floor(Math.random() * c.length)];
  return "PD-" + s;
}

export const isoData = s => typeof s === "string" && /^\d{4}-\d{2}-\d{2}$/.test(s);
