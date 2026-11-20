import { Database } from "bun:sqlite";

const dbPath = process.env.NODE_ENV === "test" ? ":memory:" : "loja.sqlite";

export const db = new Database(dbPath, { create: true });

db.run(`
  CREATE TABLE IF NOT EXISTS produtos (
    codigo INTEGER PRIMARY KEY,
    preco REAL NOT NULL,
    estoque INTEGER NOT NULL DEFAULT 0
  )
`);