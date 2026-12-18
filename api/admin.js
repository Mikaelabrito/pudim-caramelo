// API do painel (precisa estar logado).
// GET    ?r=tudo              → pedidos, gastos e config
// POST   ?r=pedido            → cria pedido (código gerado se não vier)
// PUT    ?r=pedido&id=PD-X    → salva pedido inteiro
// DELETE ?r=pedido&id=PD-X
// POST   ?r=gasto            · DELETE ?r=gasto&id=...
// PUT    ?r=config
import crypto from "node:crypto";
import { getDb, carregarConfig } from "../lib/db.js";
import { logado } from "../lib/auth.js";
import { enviar, texto, numero, gerarCodigo, isoData } from "../lib/util.js";

const STATUS = ["novo", "confirmado", "entregue", "cancelado"];
const semId = ({ _id, ...r }) => ({ ...r, _id });

function limparPedido(b, atual = {}) {
  const itens = (Array.isArray(b.itens) ? b.itens : []).slice(0, 30).map(i => ({
    prod: texto(i.prod, 40), sabor: texto(i.sabor, 40), qtd: Math.max(0, Math.floor(numero(i.qtd, 0, 999))), preco: numero(i.preco, 0, 100000),
  })).filter(i => i.prod && i.qtd > 0);
  return {
    codigo: atual.codigo,
    cliente: texto(b.cliente, 80), telefone: texto(b.telefone, 30),
    data: isoData(b.data) ? b.data : (atual.data || ""),
    outraData: b.outraData !== undefined ? !!b.outraData : !!atual.outraData,
    tipo: b.tipo === "R" ? "R" : "E", endereco: texto(b.endereco, 300),
    pagamento: texto(b.pagamento, 30), obs: texto(b.obs, 300), canal: texto(b.canal, 40),
    itens, ajuste: numero(b.ajuste),
    total: numero(itens.reduce((s, i) => s + i.qtd * i.preco, 0) + numero(b.ajuste)),
    pago: !!b.pago, status: STATUS.includes(b.status) ? b.status : (atual.status || "novo"),
    entregueEm: b.entregueEm ? texto(b.entregueEm, 40) : null,
    criadoEm: atual.criadoEm || texto(b.criadoEm, 40) || new Date().toISOString(),
    origem: atual.origem || texto(b.origem, 20) || "manual",
  };
}

function limparConfig(b, atual) {
  const lista = (v, max) => (Array.isArray(v) ? v : []).map(s => texto(s, 60)).filter(Boolean).slice(0, max);
  const c = { ...atual };
  if (typeof b.aviso === "string") c.aviso = b.aviso.replace(/\r/g, "").split("\n").map(l => texto(l, 200)).join("\n").replace(/\n{3,}/g, "\n\n").trim().slice(0, 600); // mantém as quebras de linha
  if (typeof b.pix === "string") c.pix = texto(b.pix, 80);
  if (b.metaPudins !== undefined) c.metaPudins = Math.floor(numero(b.metaPudins, 0, 1e6));
  if (b.outraData !== undefined) c.outraData = !!b.outraData;
  if (b.metaValor !== undefined) c.metaValor = numero(b.metaValor, 0, 1e8);
  if (Array.isArray(b.pagamentos) && lista(b.pagamentos, 10).length) c.pagamentos = lista(b.pagamentos, 10);
  if (Array.isArray(b.sabores)) c.sabores = lista(b.sabores, 20).length ? lista(b.sabores, 20) : ["Tradicional"];
  if (Array.isArray(b.categorias)) c.categorias = lista(b.categorias, 30).length ? lista(b.categorias, 30) : atual.categorias;
  if (Array.isArray(b.produtos)) {
    c.produtos = atual.produtos.map(p => {
      const n = b.produtos.find(x => x?.id === p.id) || {};
      return { ...p, nome: texto(n.nome, 60) || p.nome, preco: n.preco !== undefined ? numero(n.preco, 0, 100000) : p.preco };
    });
  }
  if (Array.isArray(b.datas)) {
    c.datas = b.datas.filter(d => isoData(d?.data)).slice(0, 60).map(d => ({
      data: d.data, nome: texto(d.nome, 60) || d.data,
      ate: isoData(d.ate) ? d.ate : d.data,
      cap: Math.floor(numero(d.cap, 0, 100000)), metaValor: numero(d.metaValor, 0, 1e8),
      esgotado: !!d.esgotado, mostrarPrazo: !!d.mostrarPrazo,
    })).sort((x, y) => (x.data < y.data ? -1 : 1));
  }
  return c;
}

export default async function handler(req, res) {
  try {
    if (!logado(req)) return enviar(res, 401, { erro: "Entre com a senha do painel" });
    const db = await getDb();
    const r = req.query?.r, id = texto(req.query?.id, 60);
    const pedidos = db.collection("pedidos"), gastos = db.collection("gastos");

    if (req.method === "GET" && r === "tudo") {
      const [ps, gs, config] = await Promise.all([pedidos.find({}).toArray(), gastos.find({}).toArray(), carregarConfig(db)]);
      return enviar(res, 200, { pedidos: ps.map(semId), gastos: gs.map(semId), config });
    }

    if (r === "pedido") {
      if (req.method === "POST") {
        const p = limparPedido(req.body || {});
        if (!p.cliente || !p.data || !p.itens.length) return enviar(res, 400, { erro: "Faltam cliente, data ou itens" });
        for (let t = 0; t < 5; t++) {
          p.codigo = gerarCodigo();
          try { await pedidos.insertOne({ _id: p.codigo, ...p }); return enviar(res, 200, { pedido: { ...p, _id: p.codigo } }); }
          catch (e) { if (e?.code !== 11000 || t === 4) throw e; }
        }
      }
      if (!id) return enviar(res, 400, { erro: "Falta o id" });
      if (req.method === "PUT") {
        const atual = await pedidos.findOne({ _id: id });
        if (!atual) return enviar(res, 404, { erro: "Pedido não encontrado" });
        const p = limparPedido(req.body || {}, atual);
        if (!p.cliente || !p.data || !p.itens.length) return enviar(res, 400, { erro: "Faltam cliente, data ou itens" });
        await pedidos.replaceOne({ _id: id }, p);
        return enviar(res, 200, { pedido: { ...p, _id: id } });
      }
      if (req.method === "DELETE") { await pedidos.deleteOne({ _id: id }); return enviar(res, 200, { ok: true }); }
    }

    if (r === "gasto") {
      if (req.method === "POST") {
        const b = req.body || {};
        const g = { data: isoData(b.data) ? b.data : "", valor: numero(b.valor, 0, 1e7), descricao: texto(b.descricao, 120), categoria: texto(b.categoria, 40) || "Outros", criadoEm: new Date().toISOString() };
        if (!g.data || !(g.valor > 0) || !g.descricao) return enviar(res, 400, { erro: "Preencha data, valor e descrição" });
        const _id = crypto.randomUUID();
        await gastos.insertOne({ _id, ...g });
        return enviar(res, 200, { gasto: { ...g, _id } });
      }
      if (req.method === "DELETE" && id) { await gastos.deleteOne({ _id: id }); return enviar(res, 200, { ok: true }); }
    }

    if (r === "config" && req.method === "PUT") {
      const c = limparConfig(req.body || {}, await carregarConfig(db));
      await db.collection("config").replaceOne({ _id: "geral" }, c, { upsert: true });
      return enviar(res, 200, { config: c });
    }

    return enviar(res, 400, { erro: "Pedido inválido" });
  } catch (e) {
    console.error(e);
    return enviar(res, 500, { erro: "Erro no servidor" });
  }
}
