import z from "zod";
import { TipoProduto } from "../../service/models/produto";

export const cadastrarProdutoSchema = z.object({
   codigo: z.number().int().positive(),
   preco: z.number(), // BUG: Deveria ser .positive()
   tipo: z.enum(TipoProduto).optional(),
});

export const taxaProdutoSchema = z.object({
   taxa: z.number()
});