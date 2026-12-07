import z from "zod";
import { TipoProduto } from "../../service/models/produto";

export const cadastrarProdutoSchema = z.object({
   codigo: z.number().int().positive(),
   preco: z.number().positive(),
   estoque: z.number().int().nonnegative().optional(),
   tipo: z.enum(TipoProduto).optional(),
});

export const taxaProdutoSchema = z.object({
   taxa: z.number()
});
