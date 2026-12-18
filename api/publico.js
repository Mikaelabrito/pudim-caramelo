// Página de pedidos (pública).
// GET  → produtos, dias de entrega e textos da página
// POST → cria o pedido
import { getDb, carregarConfig } from "../lib/db.js";
import { enviar, texto, hojeSP, gerarCodigo, isoData } from "../lib/util.js";
import { avisarPedido } from "../lib/email.js";

const qtdPedido = p => (p.itens || []).reduce((s, i) => s + (i.qtd || 0), 0);

async function vendidosPorDia(db) {
  const lista = await db.collection("pedidos").find({ status: { $ne: "cancelado" } }, { projection: { data: 1, itens: 1 } }).toArray();
  const m = {};
  for (const p of lista) m[p.data] = (m[p.data] || 0) + qtdPedido(p);
  return m;
}

function diasPublicos(config, vendidos) {
  return config.datas.map(d => ({
    data: d.data, nome: d.nome, ate: d.ate, mostrarPrazo: !!d.mostrarPrazo,
    esgotado: !!d.esgotado || (d.cap > 0 && (vendidos[d.data] || 0) >= d.cap),
  }));
}

export default async function handler(req, res) {
  try {
    const db = await getDb();
    const config = await carregarConfig(db);

    if (req.method === "GET") {
      const vendidos = await vendidosPorDia(db);
      res.setHeader("Cache-Control", "no-store");
      return enviar(res, 200, {
        hoje: hojeSP(),
        loja: config.loja, slogan: config.slogan, aviso: config.aviso,
        whatsapp: config.whatsapp, instagram: config.instagram,
        taxaEntregaTexto: config.taxaEntregaTexto, retiradaTexto: config.retiradaTexto,
        pagamentos: config.pagamentos, origens: config.origens,
        produtos: config.produtos.map(({ id, nome, preco, serve, desc }) => ({ id, nome, preco, serve, desc })),
        datas: diasPublicos(config, vendidos),
        outraData: config.outraData !== false,
      });
    }

    if (req.method !== "POST") return enviar(res, 405, { erro: "Método não permitido" });

    const b = req.body && typeof req.body === "object" ? req.body : {};
    if (b.site) return enviar(res, 200, { codigo: "PD-OK" }); // campo-isca contra robôs

    const hoje = hojeSP();
    // "Outra data": qualquer dia de hoje até um ano à frente; fica a confirmar pelo WhatsApp.
    const outra = b.outraData === true && config.outraData !== false;
    let dia = null;
    if (outra) {
      const limite = hojeSP(new Date(Date.now() + 366 * 864e5));
      if (!isoData(b.data) || b.data < hoje || b.data > limite) return enviar(res, 400, { erro: "Escolha no calendário um dia de hoje em diante." });
    } else {
      dia = config.datas.find(d => d.data === b.data && isoData(b.data));
      if (!dia || hoje >= dia.data) return enviar(res, 400, { erro: "Escolha um dia de entrega válido." });
      if (hoje > dia.ate) return enviar(res, 400, { erro: "Os pedidos para esse dia já foram encerrados. Escolha outro dia." });
      if (dia.esgotado) return enviar(res, 400, { erro: "Esse dia já está esgotado. Escolha outro dia." });
    }

    const tipo = b.tipo === "R" ? "R" : "E";
    const cliente = texto(b.nome, 80), telefone = texto(b.tel, 30), endereco = tipo === "E" ? texto(b.endereco, 300) : "";
    const obs = texto(b.obs, 300), canal = texto(b.canal, 40);
    const pagamento = config.pagamentos.includes(b.pagamento) ? b.pagamento : config.pagamentos[0];
    if (cliente.length < 2) return enviar(res, 400, { erro: "Informe seu nome." });
    if (telefone.replace(/\D/g, "").length < 10) return enviar(res, 400, { erro: "Informe um WhatsApp com DDD." });
    if (tipo === "E" && endereco.length < 6) return enviar(res, 400, { erro: "Informe o endereço de entrega." });

    // preço sempre vem do servidor
    const itens = [];
    for (const i of Array.isArray(b.itens) ? b.itens.slice(0, 20) : []) {
      const pr = config.produtos.find(x => x.id === i?.id);
      const q = Math.floor(Number(i?.qtd));
      if (pr && q > 0 && q <= 99) itens.push({ prod: pr.id, sabor: config.sabores[0] || "Tradicional", qtd: q, preco: pr.preco });
    }
    if (!itens.length) return enviar(res, 400, { erro: "Escolha pelo menos um pudim." });

    if (dia && dia.cap > 0) {
      const vendidos = (await vendidosPorDia(db))[dia.data] || 0;
      const pedindo = itens.reduce((s, i) => s + i.qtd, 0);
      if (vendidos + pedindo > dia.cap) {
        const resta = Math.max(0, dia.cap - vendidos);
        return enviar(res, 400, { erro: resta ? `Para esse dia só cabem mais ${resta} pudins. Ajuste a quantidade ou escolha outro dia.` : "Esse dia já está esgotado. Escolha outro dia." });
      }
    }

    const pedido = {
      cliente, telefone, data: outra ? b.data : dia.data, outraData: outra, tipo, endereco, pagamento, obs, canal, itens,
      ajuste: 0, total: itens.reduce((s, i) => s + i.qtd * i.preco, 0),
      pago: false, status: "novo", entregueEm: null, criadoEm: new Date().toISOString(), origem: "site",
    };
    for (let t = 0; t < 5; t++) {
      pedido.codigo = gerarCodigo();
      try {
        await db.collection("pedidos").insertOne({ _id: pedido.codigo, ...pedido });
        break;
      } catch (e) {
        if (e?.code !== 11000 || t === 4) throw e; // 11000 = código repetido, tenta outro
      }
    }
    await avisarPedido(pedido, config);
    return enviar(res, 200, { codigo: pedido.codigo, total: pedido.total });
  } catch (e) {
    console.error(e);
    return enviar(res, 500, { erro: req.method === "GET" ? "Não conseguimos carregar a página agora. Tente de novo em instantes." : "Não conseguimos registrar agora. Tente de novo em instantes." });
  }
}
