// POST {senha} → entra no painel · DELETE → sai · GET → diz se está logado
import { senhaCorreta, cookieDeSessao, cookieDeSaida, logado } from "../lib/auth.js";
import { enviar } from "../lib/util.js";

export default async function handler(req, res) {
  try {
    if (req.method === "GET") return enviar(res, 200, { logado: logado(req) });
    if (req.method === "DELETE") {
      res.setHeader("Set-Cookie", cookieDeSaida());
      return enviar(res, 200, { ok: true });
    }
    if (req.method !== "POST") return enviar(res, 405, { erro: "Método não permitido" });
    const senha = String(req.body?.senha || "");
    if (!senha || !senhaCorreta(senha)) {
      await new Promise(r => setTimeout(r, 800)); // atrasa tentativas
      return enviar(res, 401, { erro: "Senha incorreta" });
    }
    res.setHeader("Set-Cookie", cookieDeSessao());
    return enviar(res, 200, { ok: true });
  } catch (e) {
    console.error(e);
    return enviar(res, 500, { erro: "Login indisponível: confira as variáveis do Vercel." });
  }
}
