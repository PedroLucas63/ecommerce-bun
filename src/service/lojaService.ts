import { db } from '../db/database';
import { EstoqueInsuficienteError } from './errors/estoqueInsuficienteError';
import { ProdutoJaExisteError } from './errors/produtoJaExisteError';
import { ProdutoNaoEncontradoError } from './errors/produtoNaoEncontradoError';
import { EstoqueProduto, Item, ItemVenda, Produto, VendaProduto, TipoProduto} from './models/produto';
import {
   validarCodigo,
   validarEAgruparItensVenda,
   validarPreco,
   validarQuantidade,
   validarTipoProduto,
   validarTaxa
} from './validators/lojaValidator';

export function cadastrarProduto(codigo: number, preco: number, tipo: string = TipoProduto.NORMAL): Produto {
   validarCodigo(codigo);
   validarPreco(preco);
   validarTipoProduto(tipo);

   const novoTipo: TipoProduto = tipo as TipoProduto;

   const existente = db
      .query("SELECT codigo FROM produtos WHERE codigo = ?")
      .get(codigo);

   if (existente) {
      throw new ProdutoJaExisteError(codigo);
   }

   db.run(
      "INSERT INTO produtos (codigo, preco, estoque, tipo) VALUES (?, ?, 0, ?)",
      [codigo, preco, novoTipo]
   )

   return {
      codigo,
      preco,
      estoque: 0,
      tipo: novoTipo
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

   if (produto.estoque < quantidade) {
      throw new EstoqueInsuficienteError(codigo);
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


export function vendaProduto(itens: Item[]): VendaProduto {
   return executarVenda(validarEAgruparItensVenda(itens));
}

export function reajustarImportados(taxa: number): Produto[] {
   validarTaxa(taxa);

   return executarReajusteImportados(taxa);
}

const executarReajusteImportados = db.transaction((taxa: number): Produto[] => {
   const importados = db
      .query<Produto, [string]>(
         "SELECT codigo, preco, estoque, tipo FROM produtos WHERE tipo = ?"
      )
      .all(TipoProduto.IMPORTADO);

   if (importados.length === 0) {
      return [];
   }

   return importados.map((produto) => {
      const novoPreco = arredondar(produto.preco * (1 + taxa / 100));
      db.run(
         "UPDATE produtos SET preco = ? WHERE codigo = ?",
         [novoPreco, produto.codigo]
      );

      return {
         ...produto,
         preco: novoPreco
      };
   });
});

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
         `SELECT codigo, preco, estoque, tipo FROM produtos WHERE codigo IN (${placeholders})`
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
      throw new EstoqueInsuficienteError(codigo);
   }

   return {
      codigo,
      quantidade,
      subtotal: arredondar(produto.preco * quantidade),
      estoque: produto.estoque - quantidade
   };
}

