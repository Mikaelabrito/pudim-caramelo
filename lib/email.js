// Aviso de pedido novo por e-mail (Resend). Sem RESEND_API_KEY, não envia nada.
export async function avisarPedido(p, config) {
  const chave = process.env.RESEND_API_KEY;
  const para = process.env.EMAIL_AVISO;
  if (!chave || !para) return;
  const nomeProd = id => (config.produtos.find(x => x.id === id) || {}).nome || id;
  const dia = p.data.split("-").reverse().join("/");
  const brl = v => "R$ " + v.toFixed(2).replace(".", ",");
  const linhas = [
    "Novo pedido pelo site!", "",
    `Código: ${p.codigo}`,
    `Cliente: ${p.cliente}`,
    `WhatsApp: ${p.telefone}`,
    `Dia: ${dia} (${p.tipo === "E" ? "entrega" : "retirada"})${p.outraData ? " · OUTRA DATA, confirmar se dá" : ""}`,
    p.tipo === "E" ? `Endereço: ${p.endereco}` : null,
    `Pagamento: ${p.pagamento}`,
    `Itens: ${p.itens.map(i => `${i.qtd}x ${nomeProd(i.prod)}`).join(" + ")}`,
    `Total: ${brl(p.total)}${p.tipo === "E" ? " + entrega" : ""}`,
    p.obs ? `Obs: ${p.obs}` : null,
    p.canal ? `Como conheceu: ${p.canal}` : null,
    "",
    `Abra o painel para confirmar: ${process.env.SITE_URL || "https://www.pudimcaramelo.com.br"}/painel`,
  ].filter(l => l !== null);
  try {
    const r = await fetch("https://api.resend.com/emails", {
      method: "POST",
      headers: { Authorization: `Bearer ${chave}`, "Content-Type": "application/json" },
      body: JSON.stringify({
        from: process.env.EMAIL_REMETENTE || "Pudim & Caramelo <onboarding@resend.dev>",
        to: para.split(",").map(s => s.trim()).filter(Boolean),
        subject: `🍮 Novo pedido ${p.codigo} · ${p.cliente} · ${dia}${p.outraData ? " (outra data)" : ""}`,
        text: linhas.join("\n"),
      }),
    });
    if (!r.ok) console.error("Resend:", r.status, await r.text());
  } catch (e) {
    console.error("E-mail não enviado:", e); // o pedido já está salvo
  }
}
