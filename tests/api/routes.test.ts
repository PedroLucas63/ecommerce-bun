import { beforeEach, describe, expect, test } from "bun:test";
import { lojaRoutes } from "../../src/api/routes";
import { db } from "../../src/db/database";
import { cadastrarProduto, consultarEstoque, reporEstoque } from "../../src/service/lojaService";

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

describe("API routes - Bug 1 (Estoque insuficiente)", () => {
   beforeEach(() => {
      limparMemoria();
      cadastrarProduto(1, 10.0);
      reporEstoque(1, 5);
      cadastrarProduto(2, 20.0);
      reporEstoque(2, 3);
   });

   test("PUT /produto/:codigo/saida retorna 409 e não altera estoque quando insuficiente", async () => {
      const res = await lojaRoutes.request(jsonRequest("/produto/1/saida", "PUT", { quantidade: 6 }));

      expect(res.status).toBe(409);
      expect(await res.json()).toEqual({
         erro: "Estoque insuficiente para o produto 1",
      });
      expect(consultarEstoque(1)).toEqual({ codigo: 1, estoque: 5 });
   });

   test("POST /venda retorna 409 e não altera nenhum estoque quando insuficiente", async () => {
      const res = await lojaRoutes.request(
         jsonRequest("/venda", "POST", {
            itens: [
               { codigo: 1, quantidade: 2 },
               { codigo: 2, quantidade: 4 },
            ],
         })
      );

      expect(res.status).toBe(409);
      expect(await res.json()).toEqual({
         erro: "Estoque insuficiente para o produto 2",
      });
      expect(consultarEstoque(1)).toEqual({ codigo: 1, estoque: 5 });
      expect(consultarEstoque(2)).toEqual({ codigo: 2, estoque: 3 });
   });
});
