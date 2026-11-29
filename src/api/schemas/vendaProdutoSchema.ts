import z from "zod";

export const itemVendaSchema = z.object({
   codigo: z.number().int().positive(),
   quantidade: z.number().int() // BUG: Deveria ser .positive()
});

export const vendaProdutoSchema = z.object({
   itens: z.array(itemVendaSchema).min(1)
});
