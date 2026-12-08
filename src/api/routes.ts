import { Hono, HonoRequest } from "hono";
import { z } from "zod";
import { cadastrarProdutoSchema, taxaProdutoSchema } from "./schemas/cadastrarProdutoSchema";
import { cadastrarProduto, consultarEstoque, consultarProduto, reporEstoque, diminuirEstoque, vendaProduto, reajustarImportados } from "../service/lojaService";
import { ProdutoJaExisteError } from "../service/errors/produtoJaExisteError";
import { EstoqueInsuficienteError } from "../service/errors/estoqueInsuficienteError";
import { DadosInvalidosError } from "../service/errors/dadosInvalidosError";
import { ProdutoNaoEncontradoError } from "../service/errors/produtoNaoEncontradoError";
import { atualizarEstoqueSchema } from "./schemas/atualizarEstoqueSchema";
import { vendaProdutoSchema } from "./schemas/vendaProdutoSchema";
import { TipoProduto } from "../service/models/produto";

export const lojaRoutes = new Hono();

lojaRoutes.post("/produto", async (c) => {
   const data = await validarCorpoComSchema(c.req, cadastrarProdutoSchema);

   const produto = cadastrarProduto(
      data.codigo,
      data.preco,
      data.estoque ?? 0,
      data.tipo ?? TipoProduto.NORMAL
   );

   return c.json(produto, 201);
});

lojaRoutes.get("/produto/:codigo", async (c) => {
   const codigoParam = c.req.param("codigo");
   const codigo = Number(codigoParam);

   const produto = consultarProduto(codigo);
   if (!produto) {
      return c.json({ erro: `Produto com código ${codigo} não encontrado.` }, 404);
   }

   return c.json(produto, 200);
});

lojaRoutes.post("/venda", async (c) => {
   const data = await validarCorpoComSchema(c.req, vendaProdutoSchema);

   const resultadoVenda = vendaProduto(data.itens);

   return c.json(resultadoVenda, 201);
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

lojaRoutes.put("/produto/:codigo/entrada", async (c) => {
   const codigoParam = c.req.param("codigo");
   const codigo = Number(codigoParam);

   const data = await validarCorpoComSchema(c.req, atualizarEstoqueSchema);

   const estoqueAtualizado = reporEstoque(codigo, data.quantidade);
   if (!estoqueAtualizado) {
      return c.json({ erro: `Produto com código ${codigo} não encontrado.` }, 404);
   }

   return c.json(estoqueAtualizado, 200);
});

lojaRoutes.put("/produto/reajuste", async (c) => {
   const data = await validarCorpoComSchema(c.req, taxaProdutoSchema);

   const produtosReajustados = reajustarImportados(data.taxa);

   return c.json(produtosReajustados, 200);
});


// Validação de corpo com schema Zod:
async function validarCorpoComSchema<T>(request: HonoRequest, schema: z.ZodType<T>): Promise<T> {
   let body: unknown;

   try {
      body = await request.json();
   } catch {
      throw new DadosInvalidosError("Corpo da requisição JSON inválido.");
   }

   return schema.parse(body);
}


// Tratamento centralizado de erros
lojaRoutes.onError((error, c) => {
   if (error instanceof z.ZodError) {
      return c.json(
         {
            erro: "Dados inválidos.",
            detalhes: z.treeifyError(error),
         },
         400
      );
   }

   if (error instanceof DadosInvalidosError) {
      return c.json({ erro: error.message }, 400);
   }

   if (error instanceof ProdutoNaoEncontradoError) {
      return c.json({ erro: error.message }, 404);
   }

   if (error instanceof ProdutoJaExisteError) {
      return c.json({ erro: error.message }, 409);
   }

   if (error instanceof EstoqueInsuficienteError) {
      return c.json({ erro: error.message }, 409);
   }

   console.error("Erro interno:", error);
   return c.json({ erro: "Erro interno no servidor." }, 500);
});