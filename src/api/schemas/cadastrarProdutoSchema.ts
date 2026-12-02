import z from "zod";

export const cadastrarProdutoSchema = z.object({
   codigo: z.number().int().positive(),
   preco: z.number(), // BUG: Deveria ser .positive()
   tipo: z.string().optional()
})


export const taxaProdutoSchema = z.object({
   taxa: z.number()
})