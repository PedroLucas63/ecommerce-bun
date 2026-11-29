import { db } from '../db/database';
import { DadosInvalidosError } from './errors/dadosInvalidosError';
import { ProdutoJaExisteError } from './errors/produtoJaExisteError';
import { ProdutoNaoEncontradoError } from './errors/produtoNaoEncontradoError';
import { EstoqueProduto, Item, ItemVenda, Produto, VendaProduto } from './models/produto';
import {
   validarCodigo,
   validarEAgruparItensVenda,
   validarPreco,
   validarQuantidade
} from './validators/lojaValidator';

export function cadastrarProduto(codigo: number, preco: number): Produto {
   validarCodigo(codigo);
   validarPreco(preco);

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
   validarCodigo(codigo);
   validarQuantidade(quantidade, "A quantidade do produto deve ser um número inteiro positivo.");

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
   validarCodigo(codigo);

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
   validarCodigo(codigo);
   validarQuantidade(quantidade);

   const produto = consultarEstoque(codigo);

   if (!produto) {
      return null;
   }

   /* if (produto.estoque < quantidade) {
      throw new DadosInvalidosError("Não há estoque suficiente para a saída.");
   } */ // BUG: Deveria lançar um erro se a quantidade for maior que o estoque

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


export function vendaProduto(itens: Item[]): VendaProduto {
   return executarVenda(validarEAgruparItensVenda(itens));
}

const executarVenda = db.transaction((itensUnificados: Map<number, number>): VendaProduto => {
   const produtos = buscarProdutosPorCodigos([...itensUnificados.keys()]);
   const venda = calcularVenda(itensUnificados, produtos);

   atualizarEstoques(
      new Map(venda.itens.map((item) => [item.codigo, item.estoque]))
   );

   return venda;
});

function buscarProdutosPorCodigos(codigos: number[]): Map<number, Produto> {
   const placeholders = codigos.map(() => "?").join(", ");
   const produtos = db
      .query<Produto, number[]>(
         `SELECT codigo, preco, estoque FROM produtos WHERE codigo IN (${placeholders})`
      )
      .all(...codigos);

   return new Map(produtos.map((p) => [p.codigo, p]));
}

function calcularVenda(itensUnificados: Map<number, number>, produtos: Map<number, Produto>): VendaProduto {
   const itens = Array.from(itensUnificados, ([codigo, quantidade]) =>
      processarItem(produtos.get(codigo), codigo, quantidade)
   );

   const total = arredondar(itens.reduce((acc, item) => acc + item.subtotal, 0));

   return { total, itens };
}

function atualizarEstoques(novosEstoques: Map<number, number>): void {
   const codigos = Array.from(novosEstoques.keys());
   const placeholders = codigos.map(() => "?").join(", ");
   const cases = codigos.map(() => "WHEN ? THEN ?").join(" ");
   const params = Array.from(novosEstoques.entries()).flat();

   db.run(
      `UPDATE produtos SET estoque = CASE codigo ${cases} END WHERE codigo IN (${placeholders})`,
      [...params, ...codigos]
   );
}


function arredondar(valor: number): number {
   return Number(valor.toFixed(2));
}

function processarItem(produto: Produto | undefined, codigo: number, quantidade: number): ItemVenda {
   if (!produto) {
      throw new ProdutoNaoEncontradoError(codigo);
   }

   if (produto.estoque < quantidade) {
      throw new DadosInvalidosError(
         `Não há estoque suficiente para o produto de código ${codigo}.`
      );
   }

   return {
      codigo,
      quantidade,
      subtotal: arredondar(produto.preco * quantidade),
      estoque: produto.estoque - quantidade
   };
}

