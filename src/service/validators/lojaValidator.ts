import { DadosInvalidosError } from "../errors/dadosInvalidosError";
import { Item, TipoProduto } from "../models/produto";

export function validarCodigo(codigo: number): void {
   if (!Number.isInteger(codigo) || codigo <= 0) {
      throw new DadosInvalidosError("O código do produto deve ser um número inteiro positivo.");
   }
}

export function validarPreco(preco: number): void {
   if (typeof preco !== "number" || !Number.isFinite(preco) || preco < 0) {
      throw new DadosInvalidosError("O preço do produto deve ser um número não negativo.");
   }
}

export function validarEstoqueInicial(
   estoque: number,
   mensagem = "O estoque do produto deve ser um número inteiro não negativo."
): void {
   if (!Number.isInteger(estoque) || estoque < 0) {
      throw new DadosInvalidosError(mensagem);
   }
}

export function validarQuantidade(
   quantidade: number,
   mensagem = "A quantidade deve ser um número inteiro positivo."
): void {
   if (!Number.isInteger(quantidade) || quantidade <= 0) {
      throw new DadosInvalidosError(mensagem);
   }
}

export function validarEAgruparItensVenda(itens: Item[]): Map<number, number> {
   if (!Array.isArray(itens) || itens.length === 0) {
      throw new DadosInvalidosError("A lista de itens da venda não pode ser vazia.");
   }

   const itensAgrupados = new Map<number, number>();

   for (const item of itens) {
      if (!item) {
         throw new DadosInvalidosError("O código do produto deve ser um número inteiro positivo.");
      }

      validarCodigo(item.codigo);
      validarQuantidade(item.quantidade);

      itensAgrupados.set(item.codigo, (itensAgrupados.get(item.codigo) ?? 0) + item.quantidade);
   }

   return itensAgrupados;
}

export function validarTipoProduto(tipo: string): void {
   const isValido = Object.values(TipoProduto).includes(tipo as TipoProduto)

   if (!isValido) {
      throw new DadosInvalidosError("Esse tipo de produto não existe");
   }
}

export function validarTaxa(taxa: number): void {
   if (typeof taxa !== "number" || !Number.isFinite(taxa) || taxa <= 0) {
      throw new DadosInvalidosError("A taxa do produto deve ser um número positivo.");
   }
}
