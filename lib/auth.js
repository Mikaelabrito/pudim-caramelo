import crypto from "node:crypto";

const COOKIE = "pc_sessao";
const DURACAO = 30 * 24 * 60 * 60; // 30 dias

function segredo() {
  const s = process.env.SESSION_SECRET;
  if (!s || s.length < 16) throw new Error("SESSION_SECRET não configurado (mínimo 16 caracteres)");
  return s;
}

function assinar(valor) {
  return crypto.createHmac("sha256", segredo()).update(valor).digest("base64url");
}

function igual(a, b) {
  const x = Buffer.from(String(a)), y = Buffer.from(String(b));
  return x.length === y.length && crypto.timingSafeEqual(x, y);
}

export function senhaCorreta(senha) {
  const certa = process.env.PAINEL_SENHA;
  if (!certa) throw new Error("PAINEL_SENHA não configurada");
  // compara os hashes para não vazar o tamanho da senha
  const h = s => crypto.createHash("sha256").update(String(s)).digest();
  return crypto.timingSafeEqual(h(senha), h(certa));
}

export function cookieDeSessao() {
  const exp = Math.floor(Date.now() / 1000) + DURACAO;
  const v = `${exp}.${assinar(String(exp))}`;
  return `${COOKIE}=${v}; Path=/; HttpOnly; Secure; SameSite=Strict; Max-Age=${DURACAO}`;
}

export function cookieDeSaida() {
  return `${COOKIE}=; Path=/; HttpOnly; Secure; SameSite=Strict; Max-Age=0`;
}

export function logado(req) {
  const bruto = req.headers?.cookie || "";
  const m = bruto.split(/;\s*/).find(p => p.startsWith(COOKIE + "="));
  if (!m) return false;
  const [exp, sig] = m.slice(COOKIE.length + 1).split(".");
  if (!exp || !sig) return false;
  if (!igual(sig, assinar(exp))) return false;
  return Number(exp) > Date.now() / 1000;
}
