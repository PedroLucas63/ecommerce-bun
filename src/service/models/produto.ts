export interface Produto {
   codigo: number
   preco: number
   estoque: number
   tipo: TipoProduto
}

export interface EstoqueProduto {
   codigo: number
   estoque: number
}

export interface Item {
   codigo: number
   quantidade: number
}

export interface ItemVenda {
   codigo: number
   quantidade: number
   subtotal: number
   estoque: number
}

export interface VendaProduto {
   total: number
   itens: ItemVenda[]
}


export enum TipoProduto {
   NORMAL    = "NORMAL",
   DESTAQUE  = "DESTAQUE",
   IMPORTADO = "IMPORTADO"
}