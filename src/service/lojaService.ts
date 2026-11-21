import { db } from '../db/database';
import { DadosInvalidosError } from './errors/dadosInvalidosError';
import { ProdutoJaExisteError } from './errors/produtoJaExisteError';
import { EstoqueProduto, Produto } from './models/produto';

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
