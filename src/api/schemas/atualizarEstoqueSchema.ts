import z from "zod";

export const atualizarEstoqueSchema = z.object({
   quantidade: z.number().int() // BUG: Deveria ser .positive()
})