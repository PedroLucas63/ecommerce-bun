export class DadosInvalidosError extends Error {
   constructor(mensagem: string) {
      super(mensagem);
      this.name = "DadosInvalidosError";
   }
}