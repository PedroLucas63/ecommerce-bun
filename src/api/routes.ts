import { Hono } from "hono";
import { z } from "zod";
import { cadastrarProdutoSchema } from "./schemas/cadastrarProdutoSchema";
import { cadastrarProduto, consultarEstoque } from "../service/lojaService";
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

lojaRoutes.get("/produto/:codigo/estoque", async (c) => {
   const codigoParam = c.req.param("codigo");
   const codigo = Number(codigoParam);

   const estoque = consultarEstoque(codigo);
   if (!estoque) {
      return c.json({ erro: `Produto com código ${codigo} não encontrado.` }, 404);
   }

   return c.json(estoque, 200);
});


// Tratamento centralizado de erros
lojaRoutes.onError((error, c) => {
   if (error instanceof DadosInvalidosError) {
      return c.json({ erro: error.message }, 400);
   }

   if (error instanceof ProdutoJaExisteError) {
      return c.json({ erro: error.message }, 409);
   }

   console.error("Erro interno:", error);
   return c.json({ erro: "Erro interno no servidor." }, 500);
});