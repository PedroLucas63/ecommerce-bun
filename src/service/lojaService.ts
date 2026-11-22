import { db } from '../db/database';
import { DadosInvalidosError } from './errors/dadosInvalidosError';
import { ProdutoJaExisteError } from './errors/produtoJaExisteError';
import { ProdutoNaoEncontradoError } from './errors/produtoNaoEncontradoError';
import { EstoqueProduto, Item, ItemVenda, Produto, VendaProduto } from './models/produto';

export function cadastrarProduto(codigo: number, preco: number): Produto {
   if (!Number.isInteger(codigo) || codigo <= 0) {
      throw new DadosInvalidosError("O código do produto deve ser um número inteiro positivo.");
   }

   if (typeof preco !== "number" || !Number.isFinite(preco) || preco <= 0) {
      throw new DadosInvalidosError("O preço do produto deve ser um número positivo.");
   }

   const existente = db
      .query("SELECT codigo FROM produtos WHERE codigo = ?")
      .get(codigo);

   if (existente) {
      throw new ProdutoJaExisteError(codigo);
   }

   db.run(
      "INSERT INTO produtos (codigo, preco, estoque) VALUES (?, ?, 0)",
      [codigo, preco]
   )

   return {
      codigo,
      preco,
      estoque: 0
   }
}

export function vendaProduto(itens: Item[]): VendaProduto {
   if (!Array.isArray(itens) || itens.length === 0) {
      throw new DadosInvalidosError("A lista de itens da venda não pode ser vazia.");
   }

   for (const item of itens) {
      if (!item || !Number.isInteger(item.codigo) || item.codigo <= 0) {
         throw new DadosInvalidosError("O código do produto deve ser um número inteiro positivo.");
      }

      if (!Number.isInteger(item.quantidade) || !Number.isFinite(item.quantidade) || item.quantidade <= 0) {
         throw new DadosInvalidosError("A quantidade deve ser um número inteiro positivo.");
      }
   }

   const executarVenda = db.transaction((itensVenda: Item[]): VendaProduto => {
      // Primeiro valida a existência de todos os produtos e o estoque total necessário por produto
      const quantidadeTotalPorCodigo = new Map<number, number>();
      const produtosCache = new Map<number, Produto>();

      for (const item of itensVenda) {
         let produto = produtosCache.get(item.codigo);
         if (!produto) {
            const encontrado = db
               .query<Produto, [number]>(
                  "SELECT codigo, preco, estoque FROM produtos WHERE codigo = ?"
               )
               .get(item.codigo);

            if (!encontrado) {
               throw new ProdutoNaoEncontradoError(item.codigo);
            }

            produto = encontrado;
            produtosCache.set(item.codigo, produto);
         }

         const acumulado = (quantidadeTotalPorCodigo.get(item.codigo) ?? 0) + item.quantidade;
         if (produto.estoque < acumulado) {
            throw new DadosInvalidosError(
               `Não há estoque suficiente para o produto de código ${item.codigo}.`
            );
         }
         quantidadeTotalPorCodigo.set(item.codigo, acumulado);
      }

      // Aplica as baixas de estoque e monta o retorno
      let total = 0;
      const itensProcessados: ItemVenda[] = [];

      for (const item of itensVenda) {
         const produto = produtosCache.get(item.codigo)!;
         const novoEstoque = produto.estoque - item.quantidade;

         db.run(
            "UPDATE produtos SET estoque = ? WHERE codigo = ?",
            [novoEstoque, item.codigo]
         );

         produto.estoque = novoEstoque;

         const subtotal = Number((produto.preco * item.quantidade).toFixed(2));
         total = Number((total + subtotal).toFixed(2));

         itensProcessados.push({
            codigo: item.codigo,
            quantidade: item.quantidade,
            subtotal,
            estoque: novoEstoque
         });
      }

      return {
         total,
         itens: itensProcessados
      };
   });

   return executarVenda(itens);
}


export function reporEstoque(codigo: number, quantidade: number): EstoqueProduto | null {
   if (!Number.isInteger(quantidade) || quantidade <= 0) {
      throw new DadosInvalidosError("A quantidade do produto deve ser um número inteiro positivo.");
   }

   const produtoAtualizado = db
      .query<{ codigo: number; estoque: number }, [number, number]>(
         "UPDATE produtos SET estoque = estoque + ? WHERE codigo = ? RETURNING codigo, estoque"
      )
      .get(quantidade, codigo);

   if (!produtoAtualizado) {
      return null;
   }

   return produtoAtualizado;
}

export function consultarEstoque(codigo: number): EstoqueProduto | null {
   if (!Number.isInteger(codigo) || codigo <= 0) {
      throw new DadosInvalidosError("O código do produto deve ser um número inteiro positivo.");
   }

   const produto = db
      .query<{ codigo: number; estoque: number }, [number]>(
         "SELECT codigo, estoque FROM produtos WHERE codigo = ?"
      )
      .get(codigo);

   if (!produto) {
      return null;
   }

   return {
      codigo: produto.codigo,
      estoque: produto.estoque
   };
}

export function diminuirEstoque(codigo: number, quantidade: number): EstoqueProduto | null {
   if (!Number.isInteger(codigo) || codigo <= 0) {
      throw new DadosInvalidosError("O código do produto deve ser um número inteiro positivo.");
   }

   if (!Number.isInteger(quantidade) || !Number.isFinite(quantidade) || quantidade <= 0) {
      throw new DadosInvalidosError("A quantidade deve ser um número inteiro positivo.");
   }

   const produto = consultarEstoque(codigo);

   if (!produto) {
      return null;
   }

   if (produto.estoque < quantidade) {
      throw new DadosInvalidosError("Não há estoque suficiente para a saída.");
   }

   const novoEstoque = produto.estoque - quantidade;
   db.run(
      "UPDATE produtos SET estoque = ? WHERE codigo = ?",
      [novoEstoque, codigo]
   );

   return {
      codigo: produto.codigo,
      estoque: novoEstoque
   };
}
