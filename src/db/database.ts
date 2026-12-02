import { Database } from "bun:sqlite";

const dbPath = process.env.NODE_ENV === "test" ? ":memory:" : "loja.sqlite";

export const db = new Database(dbPath, { create: true });

db.run(`
  CREATE TABLE IF NOT EXISTS produtos (
    codigo INTEGER PRIMARY KEY,
    preco REAL NOT NULL,
    estoque INTEGER NOT NULL DEFAULT 0,
    tipo VARCHAR(15) NOT NULL DEFAULT 'NORMAL'
  )
`);

const colunas = db.query<{ name: string }, []>("PRAGMA table_info(produtos)").all();
if (!colunas.some((coluna) => coluna.name === "tipo")) {
  db.run("ALTER TABLE produtos ADD COLUMN tipo VARCHAR(15) NOT NULL DEFAULT 'NORMAL'");
}