export class ProdutoJaExisteError extends Error {
   constructor(codigo: number) {
      super(`Já existe um produto cadastrado com o código ${codigo}.`);
      this.name = "ProdutoJaExisteError";
   }
}