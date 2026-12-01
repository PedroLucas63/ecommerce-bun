import { beforeEach, describe, expect, test } from "bun:test";
import { lojaRoutes } from "../../src/api/routes";
import { db } from "../../src/db/database";

function limparMemoria() {
   db.run("DELETE FROM produtos");
}

function jsonRequest(path: string, method: string, body: unknown): Request {
   return new Request(`http://localhost${path}`, {
      method,
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify(body),
   });
}

describe("API routes - Produto Destaque", () => {
   beforeEach(limparMemoria);

   test("POST /produto com destaque=true cadastra com pontos 10", async () => {
      const res = await lojaRoutes.request(
         jsonRequest("/produto", "POST", { codigo: 1, preco: 15.0, destaque: true })
      );

      expect(res.status).toBe(201);
      expect(await res.json()).toEqual({
         codigo: 1,
         preco: 15.0,
         estoque: 0,
         pontos: 10,
      });
   });

   test("POST /venda atualiza pontos do produto destaque e GET /produto/:codigo retorna o valor atualizado", async () => {
      await lojaRoutes.request(
         jsonRequest("/produto", "POST", { codigo: 1, preco: 10.0, destaque: true })
      );
      await lojaRoutes.request(
         jsonRequest("/produto/1/entrada", "PUT", { quantidade: 60 })
      );

      const vendaRes = await lojaRoutes.request(
         jsonRequest("/venda", "POST", { itens: [{ codigo: 1, quantidade: 54 }] })
      );

      expect(vendaRes.status).toBe(201);
      expect(await vendaRes.json()).toEqual({
         total: 540.0,
         itens: [
            {
               codigo: 1,
               quantidade: 54,
               subtotal: 540.0,
               estoque: 6,
               pontos: 15,
            },
         ],
      });

      const getRes = await lojaRoutes.request("http://localhost/produto/1");
      expect(getRes.status).toBe(200);
      expect(await getRes.json()).toEqual({
         codigo: 1,
         preco: 10.0,
         estoque: 6,
         pontos: 15,
      });
   });
});
