import z from "zod";

export const cadastrarProdutoSchema = z.object({
   codigo: z.number().int().positive(),
   preco: z.number(), // BUG: Deveria ser .positive()
   destaque: z.boolean().optional().default(false)
})