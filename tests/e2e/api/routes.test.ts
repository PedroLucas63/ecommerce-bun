import { describe, test, expect } from "bun:test";

const BASE_URL = process.env.API_URL ?? "http://localhost:3000";

describe("REST API - Container", () => {
   test("GET /health retorna 200", async () => {
      const res = await fetch(`${BASE_URL}/health`);
      expect(res.status).toBe(200);
   });

   test("POST /loja/produto cria produto", async () => {
      const produto = { codigo: 1, preco: 10.0 };

      const res = await fetch(`${BASE_URL}/loja/produto`, {
         method: "POST",
         headers: { "Content-Type": "application/json" },
         body: JSON.stringify(produto),
      });
      expect(res.status).toBe(201);
      expect(await res.json()).toEqual({ ...produto, estoque: 0, tipo: "NORMAL" });
   });

   test("POST /loja/produto cria produto com estoque opcional", async () => {
      const produto = { codigo: 2, preco: 25.0, estoque: 10 };

      const res = await fetch(`${BASE_URL}/loja/produto`, {
         method: "POST",
         headers: { "Content-Type": "application/json" },
         body: JSON.stringify(produto),
      });
      expect(res.status).toBe(201);
      expect(await res.json()).toEqual({ ...produto, tipo: "NORMAL" });

      const estoqueRes = await fetch(`${BASE_URL}/loja/produto/2/estoque`, {
         method: "GET"
      });
      expect(estoqueRes.status).toBe(200);
      expect(await estoqueRes.json()).toEqual({ codigo: 2, estoque: 10 });
   });

   test("GET /loja/produto/:codigo/estoque retorna estoque do produto", async () => {
      const res = await fetch(`${BASE_URL}/loja/produto/1/estoque`, {
         method: "GET"
      });
      expect(res.status).toBe(200);
      expect(await res.json()).toEqual({ codigo: 1, estoque: 0 });
   });

   test("PUT /loja/produto/:codigo/entrada adiciona entrada ao estoque", async () => {
      const res = await fetch(`${BASE_URL}/loja/produto/1/entrada`, {
         method: "PUT",
         headers: { "Content-Type": "application/json" },
         body: JSON.stringify({ quantidade: 5 }),
      });
      expect(res.status).toBe(200);
      expect(await res.json()).toEqual({ codigo: 1, estoque: 5 });
   });

   test("PUT /loja/produto/:codigo/saida retira saida do estoque", async () => {
      const res = await fetch(`${BASE_URL}/loja/produto/1/saida`, {
         method: "PUT",
         headers: { "Content-Type": "application/json" },
         body: JSON.stringify({ quantidade: 2 }),
      });
      expect(res.status).toBe(200);
      expect(await res.json()).toEqual({ codigo: 1, estoque: 3 });
   });

   test("POST /loja/venda vende produto", async () => {
      const res = await fetch(`${BASE_URL}/loja/venda`, {
         method: "POST",
         headers: { "Content-Type": "application/json" },
         body: JSON.stringify({ itens: [{ codigo: 1, quantidade: 2 }] }),
      });
      expect(res.status).toBe(201);
      expect(await res.json()).toEqual(
         {
            total: 20.0,
            itens: [
               { codigo: 1, quantidade: 2, subtotal: 20.0, estoque: 1 }
            ]
         }
      );
   });

   test("POST /loja/produto com dados inválidos retorna 400", async () => {
      const res = await fetch(`${BASE_URL}/loja/produto`, {
         method: "POST",
         headers: { "Content-Type": "application/json" },
         body: JSON.stringify({ codigo: -1, preco: 10 }),
      });

      expect(res.status).toBe(400);
   });

   test("POST /loja/produto com estoque negativo retorna 400", async () => {
      const res = await fetch(`${BASE_URL}/loja/produto`, {
         method: "POST",
         headers: { "Content-Type": "application/json" },
         body: JSON.stringify({ codigo: 3, preco: 10, estoque: -1 }),
      });

      expect(res.status).toBe(400);
   });
});
