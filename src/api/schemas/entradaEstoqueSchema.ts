import z from "zod";

export const entradaEstoqueSchema = z.object({
   quantidade: z.number().int().positive(),
});
