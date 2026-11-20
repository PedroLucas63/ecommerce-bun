import { db } from '../db/database';
import { DadosInvalidosError } from './errors/dadosInvalidosError';
import { ProdutoJaExisteError } from './errors/produtoJaExisteError';
import { Produto } from './models/produto';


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