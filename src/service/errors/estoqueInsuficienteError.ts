export class EstoqueInsuficienteError extends Error {
   constructor(codigo: number) {
      super(`Estoque insuficiente para o produto ${codigo}`);
      this.name = "EstoqueInsuficienteError";
   }
}
