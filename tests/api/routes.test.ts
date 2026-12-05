import { expect, test, describe, beforeEach } from "bun:test";
import { lojaRoutes } from "../../src/api/routes";
import { db } from "../../src/db/database";

function limparBanco() {
   db.run("DELETE FROM produtos");
}

describe("API Loja", () => {
   beforeEach(limparBanco);

   test("POST /produto cadastra um produto com sucesso", async () => {
      const res = await lojaRoutes.request("/produto", {
         method: "POST",
         headers: { "Content-Type": "application/json" },
         body: JSON.stringify({ codigo: 1, preco: 25.5 }),
      });

      expect(res.status).toBe(201);
      const body = await res.json();
      expect(body).toEqual({ codigo: 1, preco: 25.5, estoque: 0 });
   });

   test("GET /produto/:codigo/estoque retorna o estoque do produto", async () => {
      await lojaRoutes.request("/produto", {
         method: "POST",
         headers: { "Content-Type": "application/json" },
         body: JSON.stringify({ codigo: 2, preco: 15 }),
      });

      const res = await lojaRoutes.request("/produto/2/estoque");

      expect(res.status).toBe(200);
      const body = await res.json();
      expect(body).toEqual({ codigo: 2, estoque: 0 });
   });

   test("POST /produto com dados inválidos (teste propositalmente errado)", async () => {
      const res = await lojaRoutes.request("/produto", {
         method: "POST",
         headers: { "Content-Type": "application/json" },
         body: JSON.stringify({ codigo: -1, preco: 10 }),
      });

      // A API retorna 400 na validação; esperamos 201 de propósito para o teste falhar
      expect(res.status).toBe(201);
   });
});
