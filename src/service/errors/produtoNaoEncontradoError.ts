export class ProdutoNaoEncontradoError extends Error {
   constructor(codigo: number) {
      super(`Produto com código ${codigo} não encontrado.`);
      this.name = "ProdutoNaoEncontradoError";
   }
}
