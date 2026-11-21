import { Hono, HonoRequest } from "hono";
import { z } from "zod";
import { cadastrarProdutoSchema } from "./schemas/cadastrarProdutoSchema";
import { cadastrarProduto, consultarEstoque, diminuirEstoque } from "../service/lojaService";
import { ProdutoJaExisteError } from "../service/errors/produtoJaExisteError";
import { DadosInvalidosError } from "../service/errors/dadosInvalidosError";
import { atualizarEstoqueSchema } from "./schemas/atualizarEstoqueSchema";

export const lojaRoutes = new Hono();

lojaRoutes.post("/produto", async (c) => {
   const data = await validarCorpoComSchema(c.req, cadastrarProdutoSchema);

   const produto = cadastrarProduto(
      data.codigo,
      data.preco
   );

   return c.json(produto, 201);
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

lojaRoutes.put("/produto/:codigo/saida", async (c) => {
   const codigoParam = c.req.param("codigo");
   const codigo = Number(codigoParam);

   const data = await validarCorpoComSchema(c.req, atualizarEstoqueSchema);

   const estoque = diminuirEstoque(codigo, data.quantidade);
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

// Validação de corpo com schema Zod:
async function validarCorpoComSchema<T>(request: HonoRequest, schema: z.ZodType<T>): Promise<T> {
   let body: unknown;

   try {
      body = await request.json();
   } catch {
      throw new DadosInvalidosError("Corpo da requisição JSON inválido.");
   }

   const validacao = schema.safeParse(body);
   if (!validacao.success) {
      throw new DadosInvalidosError("Dados inválidos: " + validacao.error.message);
   }

   return validacao.data;
}