import { db } from '../db/database';
import { DadosInvalidosError } from './errors/dadosInvalidosError';
import { ProdutoJaExisteError } from './errors/produtoJaExisteError';
import { ProdutoNaoEncontradoError } from './errors/produtoNaoEncontradoError';
import { EstoqueProduto, Item, ItemVenda, Produto, ProdutoDestaque, VendaProduto } from './models/produto';
import {
   validarCodigo,
   validarEAgruparItensVenda,
   validarPreco,
   validarQuantidade
} from './validators/lojaValidator';

const PONTOS_INICIAL_DESTAQUE = 10;
const VENDAS_POR_PONTO = 10;

interface ProdutoRow extends Produto {
   pontos: number | null;
}

export function cadastrarProduto(codigo: number, preco: number, destaque = false
): Produto | ProdutoDestaque {
   validarCodigo(codigo);
   validarPreco(preco);

   const existente = db
      .query("SELECT codigo FROM produtos WHERE codigo = ?")
      .get(codigo);

   if (existente) {
      throw new ProdutoJaExisteError(codigo);
   }

   const pontos = destaque ? PONTOS_INICIAL_DESTAQUE : null;

   db.run(
      "INSERT INTO produtos (codigo, preco, estoque, pontos) VALUES (?, ?, 0, ?)",
      [codigo, preco, pontos]
   );

   if (pontos !== null) {
      return {
         codigo,
         preco,
         estoque: 0,
         pontos: pontos
      };
   }

   return {
      codigo,
      preco,
      estoque: 0
   };
}

export function consultarProduto(codigo: number): Produto | ProdutoDestaque | null {
   validarCodigo(codigo);

   const produto = db
      .query<ProdutoRow, [number]>(
         "SELECT codigo, preco, estoque, pontos FROM produtos WHERE codigo = ?"
      )
      .get(codigo);

   if (!produto) {
      return null;
   }

   if (produto.pontos !== null) {
      return {
         codigo: produto.codigo,
         preco: produto.preco,
         estoque: produto.estoque,
         pontos: produto.pontos
      };
   }

   return {
      codigo: produto.codigo,
      preco: produto.preco,
      estoque: produto.estoque
   };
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

   atualizarProdutosVenda(venda.itens);

   return venda;
});

function buscarProdutosPorCodigos(codigos: number[]): Map<number, ProdutoRow> {
   const placeholders = codigos.map(() => "?").join(", ");
   const produtos = db
      .query<ProdutoRow, number[]>(
         `SELECT codigo, preco, estoque, pontos FROM produtos WHERE codigo IN (${placeholders})`
      )
      .all(...codigos);

   return new Map(produtos.map((p) => [p.codigo, p]));
}

function calcularVenda(itensUnificados: Map<number, number>, produtos: Map<number, ProdutoRow>): VendaProduto {
   const itens = Array.from(itensUnificados, ([codigo, quantidade]) =>
      processarItem(produtos.get(codigo), codigo, quantidade)
   );

   const total = arredondar(itens.reduce((acc, item) => acc + item.subtotal, 0));

   return { total, itens };
}

function atualizarProdutosVenda(itens: ItemVenda[]): void {
   const stmt = db.query("UPDATE produtos SET estoque = ?, pontos = ? WHERE codigo = ?");
   for (const item of itens) {
      stmt.run(item.estoque, item.pontos ?? null, item.codigo);
   }
}


function arredondar(valor: number): number {
   return Number(valor.toFixed(2));
}

function processarItem(produto: ProdutoRow | undefined, codigo: number, quantidade: number): ItemVenda {
   if (!produto) {
      throw new ProdutoNaoEncontradoError(codigo);
   }

   if (produto.estoque < quantidade) {
      throw new DadosInvalidosError(
         `Não há estoque suficiente para o produto de código ${codigo}.`
      );
   }

   const itemVenda: ItemVenda = {
      codigo,
      quantidade,
      subtotal: arredondar(produto.preco * quantidade),
      estoque: produto.estoque - quantidade
   };

   if (produto.pontos !== null) {
      itemVenda.pontos = produto.pontos + Math.floor(quantidade / VENDAS_POR_PONTO);
   }

   return itemVenda;
}

