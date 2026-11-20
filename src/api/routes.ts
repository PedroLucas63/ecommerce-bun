import { Hono } from "hono";
import { z } from "zod";
import { cadastrarProdutoSchema } from "./schemas/cadastrarProdutoSchema";
import { cadastrarProduto } from "../service/lojaService";
import { ProdutoJaExisteError } from "../service/errors/produtoJaExisteError";
import { DadosInvalidosError } from "../service/errors/dadosInvalidosError";

export const lojaRoutes = new Hono();

lojaRoutes.post("/produto", async (c) => {
   let body: unknown;

   try {
      body = await c.req.json();
   } catch {
      return c.json({ erro: "Corpo da requisição JSON inválido." }, 400);
   }

   const validacao = cadastrarProdutoSchema.safeParse(body);
   if (!validacao.success) {
      return c.json(
         {
            erro: "Dados inválidos.",
            detalhes: z.treeifyError(validacao.error),
         },
         400
      );
   }

   try {
      const produto = cadastrarProduto(
         validacao.data.codigo,
         validacao.data.preco
      );

      return c.json(produto, 201);
   } catch (error) {
      if (error instanceof ProdutoJaExisteError) {
         return c.json({ erro: error.message }, 409);
      }
      if (error instanceof DadosInvalidosError) {
         return c.json({ erro: error.message }, 400);
      }

      return c.json({ erro: "Erro interno no servidor." }, 500);
   }
});