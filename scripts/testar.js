// Testes rápidos com banco em memória: `npm test`
import assert from "node:assert/strict";
import { usarBancoDeTeste } from "../lib/db.js";
import publico from "../api/publico.js";
import login from "../api/login.js";
import admin from "../api/admin.js";

process.env.PAINEL_SENHA = "senha-teste";
process.env.SESSION_SECRET = "segredo-de-teste-com-tamanho";

// --- banco falso ---
function colecao() {
  const docs = new Map();
  const casa = (d, q) => Object.entries(q || {}).every(([k, v]) => (v && typeof v === "object" && "$ne" in v ? d[k] !== v.$ne : d[k] === v));
  return {
    docs,
    find: q => ({ toArray: async () => [...docs.values()].filter(d => casa(d, q)).map(d => structuredClone(d)) }),
    findOne: async q => { const d = [...docs.values()].find(d => casa(d, q)); return d ? structuredClone(d) : null; },
    insertOne: async d => { if (docs.has(d._id)) { const e = new Error("dup"); e.code = 11000; throw e; } docs.set(d._id, structuredClone(d)); },
    replaceOne: async (q, d, o) => { if (docs.has(q._id) || o?.upsert) docs.set(q._id, { ...structuredClone(d), _id: q._id }); },
    deleteOne: async q => { docs.delete(q._id); },
  };
}
const cols = {};
usarBancoDeTeste({ collection: n => (cols[n] ||= colecao()) });

// --- req/res falsos ---
async function chamar(fn, { method = "GET", body, query = {}, cookie } = {}) {
  const res = { statusCode: 200, headers: {}, corpo: "" };
  res.status = c => { res.statusCode = c; return res; };
  res.setHeader = (k, v) => { res.headers[k.toLowerCase()] = v; };
  res.end = s => { res.corpo = s; };
  await fn({ method, body, query, headers: cookie ? { cookie } : {} }, res);
  return { status: res.statusCode, dados: JSON.parse(res.corpo || "{}"), headers: res.headers };
}

const amanhaMais = n => { const d = new Date(Date.now() + n * 864e5); return new Intl.DateTimeFormat("en-CA", { timeZone: "America/Sao_Paulo" }).format(d); };

// config de teste com dias no futuro
cols.config = colecao();
const diaA = amanhaMais(5), diaB = amanhaMais(9), diaVelho = amanhaMais(3);
await cols.config.replaceOne({ _id: "geral" }, {
  datas: [
    { data: diaA, nome: "Dia A", ate: amanhaMais(3), cap: 5, metaValor: 100, esgotado: false, mostrarPrazo: true },
    { data: diaB, nome: "Dia B", ate: amanhaMais(7), cap: 0, metaValor: 0, esgotado: true, mostrarPrazo: false },
    { data: diaVelho, nome: "Dia encerrado", ate: amanhaMais(-1), cap: 0, metaValor: 0, esgotado: false, mostrarPrazo: false },
  ],
}, { upsert: true });

// 1. página carrega config
let r = await chamar(publico);
assert.equal(r.status, 200);
assert.equal(r.dados.produtos.length, 3);
assert.equal(r.dados.datas.find(d => d.data === diaB).esgotado, true);

// 2. pedido válido, preço calculado no servidor (ignora preço vindo do cliente)
const base = { data: diaA, tipo: "E", pagamento: "Pix", nome: "Ana Souza", tel: "(61) 99999-1111", endereco: "Rua A, 10", itens: [{ id: "1L", qtd: 2, preco: 1 }, { id: "80ml", qtd: 1 }] };
r = await chamar(publico, { method: "POST", body: base });
assert.equal(r.status, 200, JSON.stringify(r.dados));
assert.equal(r.dados.total, 168);
const cod = r.dados.codigo;
assert.match(cod, /^PD-/);
assert.equal(cols.pedidos.docs.get(cod).origem, "site");

// 3. validações
for (const [mud, msg] of [[{ nome: "" }, "nome"], [{ tel: "123" }, "WhatsApp"], [{ endereco: "" }, "endereço"], [{ data: diaB }, "esgotado"], [{ data: diaVelho }, "encerrados"], [{ itens: [{ id: "xx", qtd: 3 }] }, "pelo menos"], [{ data: "2020-01-01" }, "válido"]]) {
  r = await chamar(publico, { method: "POST", body: { ...base, ...mud } });
  assert.equal(r.status, 400, msg); assert.ok(r.dados.erro.includes(msg), r.dados.erro + " ≠ " + msg);
}
// 4. capacidade: já tem 3 de 5
r = await chamar(publico, { method: "POST", body: { ...base, itens: [{ id: "80ml", qtd: 3 }] } });
assert.equal(r.status, 400); assert.ok(r.dados.erro.includes("2 pudins"));
r = await chamar(publico, { method: "POST", body: { ...base, itens: [{ id: "80ml", qtd: 2 }] } });
assert.equal(r.status, 200);
r = await chamar(publico);
assert.equal(r.dados.datas.find(d => d.data === diaA).esgotado, true, "lotou sozinho");
// 5. robô (campo-isca) não grava
const antes = cols.pedidos.docs.size;
r = await chamar(publico, { method: "POST", body: { ...base, site: "spam" } });
assert.equal(cols.pedidos.docs.size, antes);

// 5b. "Outra data": qualquer dia de hoje em diante, sem checar capacidade; fica marcado
const outroDia = amanhaMais(20);
r = await chamar(publico);
assert.equal(r.dados.outraData, true);
r = await chamar(publico, { method: "POST", body: { ...base, data: outroDia, outraData: true } });
assert.equal(r.status, 200, JSON.stringify(r.dados));
assert.equal(cols.pedidos.docs.get(r.dados.codigo).outraData, true);
assert.equal(cols.pedidos.docs.get(r.dados.codigo).data, outroDia);
cols.pedidos.docs.delete(r.dados.codigo);
r = await chamar(publico, { method: "POST", body: { ...base, data: amanhaMais(-2), outraData: true } });
assert.equal(r.status, 400); assert.ok(r.dados.erro.includes("hoje em diante"));
r = await chamar(publico, { method: "POST", body: { ...base, data: outroDia } }); // sem a marca, só dias da agenda
assert.equal(r.status, 400); assert.ok(r.dados.erro.includes("válido"));
r = await chamar(publico, { method: "POST", body: { ...base, data: diaA, outraData: true, itens: [{ id: "1L", qtd: 9 }] } }); // dia lotado, mas outra data não usa capacidade
assert.equal(r.status, 200); cols.pedidos.docs.delete(r.dados.codigo);

// 6. painel exige login
r = await chamar(admin, { query: { r: "tudo" } });
assert.equal(r.status, 401);
r = await chamar(login, { method: "POST", body: { senha: "errada" } });
assert.equal(r.status, 401);
r = await chamar(login, { method: "POST", body: { senha: "senha-teste" } });
assert.equal(r.status, 200);
const cookie = r.headers["set-cookie"].split(";")[0];
r = await chamar(login, { cookie });
assert.equal(r.dados.logado, true);
r = await chamar(login, { cookie: cookie.slice(0, -2) + "xx" });
assert.equal(r.dados.logado, false, "cookie adulterado");

// 7. admin: listar, editar, confirmar, novo manual, excluir
r = await chamar(admin, { query: { r: "tudo" }, cookie });
assert.equal(r.status, 200); assert.equal(r.dados.pedidos.length, 2);
const p = r.dados.pedidos.find(x => x._id === cod);
r = await chamar(admin, { method: "PUT", query: { r: "pedido", id: cod }, body: { ...p, status: "confirmado", pago: true, ajuste: 10 }, cookie });
assert.equal(r.status, 200); assert.equal(r.dados.pedido.total, 178); assert.equal(r.dados.pedido.origem, "site");
r = await chamar(admin, { method: "POST", query: { r: "pedido" }, body: { cliente: "Bia", data: diaA, itens: [{ prod: "250ml", qtd: 2, preco: 25 }] }, cookie });
assert.equal(r.status, 200); const cod2 = r.dados.pedido._id;
r = await chamar(admin, { method: "DELETE", query: { r: "pedido", id: cod2 }, cookie });
assert.ok(!cols.pedidos.docs.has(cod2));

// 8. gastos e config
r = await chamar(admin, { method: "POST", query: { r: "gasto" }, body: { data: diaA, valor: 42.5, descricao: "Leite condensado", categoria: "Ingredientes" }, cookie });
assert.equal(r.status, 200);
r = await chamar(admin, { method: "PUT", query: { r: "config" }, body: { pix: "chave", aviso: "Oi", datas: [{ data: diaB, nome: "B", ate: diaB, cap: "3" }] }, cookie });
assert.equal(r.status, 200); assert.equal(r.dados.config.datas.length, 1); assert.equal(r.dados.config.outraData, true); assert.equal(r.dados.config.datas[0].cap, 3); assert.equal(r.dados.config.produtos.length, 3);

r = await chamar(admin, { method: "PUT", query: { r: "config" }, body: { outraData: false }, cookie });
assert.equal(r.dados.config.outraData, false);
r = await chamar(publico);
assert.equal(r.dados.outraData, false);
r = await chamar(publico, { method: "POST", body: { ...base, data: outroDia, outraData: true } });
assert.equal(r.status, 400, "outra data desligada");

console.log("✓ Todos os testes passaram");
