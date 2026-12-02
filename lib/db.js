import { MongoClient } from "mongodb";
import { PADRAO } from "./padrao.js";

// Reaproveita a conexão entre chamadas (importante no Vercel).
let clientePromise = globalThis.__pudimMongo;
let bancoDeTeste = null;

export function usarBancoDeTeste(db) { bancoDeTeste = db; }

export async function getDb() {
  if (bancoDeTeste) return bancoDeTeste;
  if (!process.env.MONGODB_URI) throw new Error("MONGODB_URI não configurada");
  if (!clientePromise) {
    clientePromise = new MongoClient(process.env.MONGODB_URI, { maxPoolSize: 5 }).connect();
    globalThis.__pudimMongo = clientePromise;
  }
  const cliente = await clientePromise;
  return cliente.db(process.env.MONGODB_DB || "pudim");
}

export async function carregarConfig(db) {
  const salvo = await db.collection("config").findOne({ _id: "geral" });
  const c = { ...PADRAO, ...(salvo || {}) };
  delete c._id;
  return c;
}
