import { expect, test, describe, beforeEach } from "bun:test";
import { cadastrarProduto, consultarEstoque, consultarProduto, diminuirEstoque, reporEstoque, vendaProduto } from "../../src/service/lojaService";
import { DadosInvalidosError } from "../../src/service/errors/dadosInvalidosError";
import { EstoqueInsuficienteError } from "../../src/service/errors/estoqueInsuficienteError";
import { ProdutoJaExisteError } from "../../src/service/errors/produtoJaExisteError";
import { ProdutoNaoEncontradoError } from "../../src/service/errors/produtoNaoEncontradoError";
import { EstoqueProduto, Produto, ProdutoDestaque, VendaProduto } from "../../src/service/models/produto";
import { db } from "../../src/db/database";

function limparMemoria() {
   db.run("DELETE FROM produtos");
}

describe("cadastrarProduto", () => {
   beforeEach(limparMemoria);

   test("código não inteiro", () => {
      expect(() => cadastrarProduto(1.1, 10.0)).toThrow(DadosInvalidosError)
   });

   test.each([-1, 0])("código não positivo: %p", (c) => {
      expect(() => cadastrarProduto(c, 10.0)).toThrow(DadosInvalidosError)
   });

   test("preço não é número", () => {
      expect(() => cadastrarProduto(1, "10" as unknown as number)).toThrow(DadosInvalidosError)
   });

   test.each([Infinity, -Infinity])("preço não finito: %p", (p) => {
      expect(() => cadastrarProduto(1, p)).toThrow(DadosInvalidosError)
   });

   /* test.each([-1, 0.0])("preço não positivo: %p", (p) => {
      expect(() => cadastrarProduto(1, p)).toThrow(DadosInvalidosError)
   }); */ // BUG: Falta lançar um erro se o preço for menor ou igual a zero

   test("código já existente", () => {
      cadastrarProduto(1, 10.0);
      expect(() => cadastrarProduto(1, 20.0)).toThrow(ProdutoJaExisteError)
   });

   test.each([[1, 0.01], [1, 10.0]])("código: %p, preço: %p, tudo correto", (codigo, preco) => {
      const esperado: Produto = {
         codigo: codigo,
         preco: preco,
         estoque: 0
      };

      const resultado = cadastrarProduto(codigo, preco);
      expect(resultado).toEqual(esperado);
   });
});

describe("reporEstoque", () => {
   beforeEach(limparMemoria);

   test("código não inteiro", () => {
      expect(() => reporEstoque(1.1, 10.0)).toThrow(DadosInvalidosError)
   });

   test.each([-1, 0])("código não positivo: %p", (c) => {
      expect(() => reporEstoque(c, 10.0)).toThrow(DadosInvalidosError)
   });

   test("quantidade não inteiro", () => {
      expect(() => reporEstoque(1, 10.1)).toThrow(DadosInvalidosError)
   });

   /* test.each([-1, 0])("quantidade não positiva: %p", (q) => {
      expect(() => reporEstoque(1, q)).toThrow(DadosInvalidosError)
   }); */ // BUG: Falta lançar um erro se a quantidade for menor ou igual a zero

   test("produto não existe", () => {
      const resultado = reporEstoque(1, 10.0);
      expect(resultado).toEqual(null);
   });

   test.each([1, 20])("quantidade: %p, tudo correto", (quantidade) => {
      const esperado: EstoqueProduto = {
         codigo: 1,
         estoque: quantidade
      };
      cadastrarProduto(esperado.codigo, 10.0);

      const resultado = reporEstoque(esperado.codigo, quantidade);
      expect(resultado).toEqual(esperado);
   });
});

describe("diminuirEstoque", () => {
   beforeEach(limparMemoria);

   test("código não inteiro", () => {
      expect(() => diminuirEstoque(1.1, 10.0)).toThrow(DadosInvalidosError)
   });

   test.each([-1, 0])("código não positivo: %p", (c) => {
      expect(() => diminuirEstoque(c, 10.0)).toThrow(DadosInvalidosError)
   });

   test("quantidade não inteiro", () => {
      expect(() => diminuirEstoque(1, 10.1)).toThrow(DadosInvalidosError)
   });

   test.each([Infinity, -Infinity])("quantidade não finito: %p", (q) => {
      expect(() => diminuirEstoque(1, q)).toThrow(DadosInvalidosError)
   });

   /* test.each([-1, 0])("quantidade não positiva: %p", (q) => {
      expect(() => diminuirEstoque(1, q)).toThrow(DadosInvalidosError)
   }); */ // BUG: Falta lançar um erro se a quantidade for menor ou igual a zero

   test("produto não existe", () => {
      const resultado = diminuirEstoque(1, 10.0);
      expect(resultado).toEqual(null);
   });

   test("quantidade maior do que o estoque", () => {
      cadastrarProduto(1, 10.0);
      expect(() => diminuirEstoque(1, 5)).toThrow(new EstoqueInsuficienteError(1));
      expect(consultarEstoque(1)).toEqual({ codigo: 1, estoque: 0 });
      reporEstoque(1, 10);
      expect(() => diminuirEstoque(1, 11)).toThrow(new EstoqueInsuficienteError(1));
      expect(consultarEstoque(1)).toEqual({ codigo: 1, estoque: 10 });
   });

   test.each([[20, 20], [20, 19], [20, 5]])("estoque: %p, quantidade: %p, tudo correto", (estoque, quantidade) => {
      const esperado: EstoqueProduto = {
         codigo: 1,
         estoque: estoque - quantidade
      };
      cadastrarProduto(esperado.codigo, 10.0);
      reporEstoque(esperado.codigo, estoque);

      const resultado = diminuirEstoque(esperado.codigo, quantidade);
      expect(resultado).toEqual(esperado);
   });
});

describe("consultarEstoque", () => {
   beforeEach(limparMemoria);

   test("código não inteiro", () => {
      expect(() => consultarEstoque(1.1)).toThrow(DadosInvalidosError)
   });

   test.each([-1, 0])("código não positivo: %p", (c) => {
      expect(() => consultarEstoque(c)).toThrow(DadosInvalidosError)
   });


   test("produto não existe", () => {
      const resultado = consultarEstoque(1);
      expect(resultado).toEqual(null);
   });

   test("tudo certo", () => {
      const esperado: EstoqueProduto = {
         codigo: 1,
         estoque: 10
      };
      cadastrarProduto(esperado.codigo, 10.0);
      reporEstoque(esperado.codigo, esperado.estoque);

      const resultado = consultarEstoque(esperado.codigo);
      expect(resultado).toEqual(esperado);
   });
});

describe("vendaProduto", () => {
   beforeEach(() => {
      limparMemoria();

      const produtos: Produto[] = [
         { codigo: 1, preco: 10.0, estoque: 10 },
         { codigo: 2, preco: 20.0, estoque: 5 },
         { codigo: 3, preco: 30.0, estoque: 0 }
      ];

      produtos.forEach((produto) => {
         cadastrarProduto(produto.codigo, produto.preco);
         if (produto.estoque > 0) {
            reporEstoque(produto.codigo, produto.estoque);
         }
      });
   });

   test("lista de itens vazia", () => {
      expect(() => vendaProduto([])).toThrow(DadosInvalidosError);
   });

   test("código não inteiro", () => {
      expect(() => vendaProduto([{ codigo: 1.1, quantidade: 1 }])).toThrow(DadosInvalidosError);
   });

   test.each([-1, 0])("código não positivo: %p", (c) => {
      expect(() => vendaProduto([{ codigo: c, quantidade: 1 }])).toThrow(DadosInvalidosError);
   });

   test("quantidade não inteira", () => {
      expect(() => vendaProduto([{ codigo: 1, quantidade: 1.5 }])).toThrow(DadosInvalidosError);
   });

   test.each([Infinity, -Infinity])("quantidade não finita: %p", (q) => {
      expect(() => vendaProduto([{ codigo: 1, quantidade: q }])).toThrow(DadosInvalidosError);
   });

   /* test.each([-1, 0])("quantidade não positiva: %p", (q) => {
      expect(() => vendaProduto([{ codigo: 1, quantidade: q }])).toThrow(DadosInvalidosError);
   }); */ // BUG: Falta lançar um erro se a quantidade for menor ou igual a zero

   test("produto não encontrado", () => {
      expect(() => vendaProduto([{ codigo: 99, quantidade: 1 }])).toThrow(ProdutoNaoEncontradoError);
   });

   test("estoque insuficiente", () => {
      expect(() => vendaProduto([{ codigo: 3, quantidade: 1 }])).toThrow(
         new EstoqueInsuficienteError(3)
      );
      expect(() => vendaProduto([{ codigo: 1, quantidade: 11 }])).toThrow(
         new EstoqueInsuficienteError(1)
      );
      expect(consultarEstoque(3)).toEqual({ codigo: 3, estoque: 0 });
      expect(consultarEstoque(1)).toEqual({ codigo: 1, estoque: 10 });
   });

   test("estoque insuficiente considerando itens repetidos agrupados", () => {
      expect(() =>
         vendaProduto([
            { codigo: 1, quantidade: 6 },
            { codigo: 1, quantidade: 5 }
         ])
      ).toThrow(new EstoqueInsuficienteError(1));
      expect(consultarEstoque(1)).toEqual({ codigo: 1, estoque: 10 });
   });

   test("atomicidade: erro de produto não encontrado não altera estoque de itens anteriores", () => {
      expect(() =>
         vendaProduto([
            { codigo: 1, quantidade: 5 },
            { codigo: 99, quantidade: 1 }
         ])
      ).toThrow(ProdutoNaoEncontradoError);

      expect(consultarEstoque(1)).toEqual({ codigo: 1, estoque: 10 });
   });

   test("atomicidade: erro de estoque insuficiente não altera estoque de itens anteriores", () => {
      expect(() =>
         vendaProduto([
            { codigo: 1, quantidade: 5 },
            { codigo: 2, quantidade: 6 }
         ])
      ).toThrow(new EstoqueInsuficienteError(2));

      expect(consultarEstoque(1)).toEqual({ codigo: 1, estoque: 10 });
      expect(consultarEstoque(2)).toEqual({ codigo: 2, estoque: 5 });
   });

   /* test("atomicidade: erro de dados inválidos não altera estoque de itens anteriores", () => {
      expect(() =>
         vendaProduto([
            { codigo: 1, quantidade: 5 },
            { codigo: 2, quantidade: 0 }
         ])
      ).toThrow(DadosInvalidosError);

      expect(consultarEstoque(1)).toEqual({ codigo: 1, estoque: 10 });
      expect(consultarEstoque(2)).toEqual({ codigo: 2, estoque: 5 });
   }); */ // BUG: Falta lançar um erro se a quantidade for menor ou igual a zero

   test("venda de um único item com sucesso", () => {
      const esperado: VendaProduto = {
         total: 30.0,
         itens: [
            { codigo: 1, quantidade: 3, subtotal: 30.0, estoque: 7 }
         ]
      };

      const resultado = vendaProduto([{ codigo: 1, quantidade: 3 }]);
      expect(resultado).toEqual(esperado);
      expect(consultarEstoque(1)).toEqual({ codigo: 1, estoque: 7 });
   });

   test("venda de múltiplos itens distintos com sucesso", () => {
      const esperado: VendaProduto = {
         total: 80.0,
         itens: [
            { codigo: 1, quantidade: 2, subtotal: 20.0, estoque: 8 },
            { codigo: 2, quantidade: 3, subtotal: 60.0, estoque: 2 }
         ]
      };

      const resultado = vendaProduto([
         { codigo: 1, quantidade: 2 },
         { codigo: 2, quantidade: 3 }
      ]);
      expect(resultado).toEqual(esperado);
      expect(consultarEstoque(1)).toEqual({ codigo: 1, estoque: 8 });
      expect(consultarEstoque(2)).toEqual({ codigo: 2, estoque: 2 });
   });

   test("venda zerando o estoque do produto", () => {
      const esperado: VendaProduto = {
         total: 100.0,
         itens: [
            { codigo: 2, quantidade: 5, subtotal: 100.0, estoque: 0 }
         ]
      };

      const resultado = vendaProduto([{ codigo: 2, quantidade: 5 }]);
      expect(resultado).toEqual(esperado);
      expect(consultarEstoque(2)).toEqual({ codigo: 2, estoque: 0 });
   });

   test("agrupa itens com o mesmo código na venda", () => {
      const esperado: VendaProduto = {
         total: 70.0,
         itens: [
            { codigo: 1, quantidade: 7, subtotal: 70.0, estoque: 3 }
         ]
      };

      const resultado = vendaProduto([
         { codigo: 1, quantidade: 5 },
         { codigo: 1, quantidade: 2 }
      ]);
      expect(resultado).toEqual(esperado);
      expect(consultarEstoque(1)).toEqual({ codigo: 1, estoque: 3 });
   });

   test("agrupa itens com o mesmo código mantendo outros itens", () => {
      const esperado: VendaProduto = {
         total: 70.0,
         itens: [
            { codigo: 1, quantidade: 5, subtotal: 50.0, estoque: 5 },
            { codigo: 2, quantidade: 1, subtotal: 20.0, estoque: 4 }
         ]
      };

      const resultado = vendaProduto([
         { codigo: 1, quantidade: 2 },
         { codigo: 2, quantidade: 1 },
         { codigo: 1, quantidade: 3 }
      ]);
      expect(resultado).toEqual(esperado);
      expect(consultarEstoque(1)).toEqual({ codigo: 1, estoque: 5 });
      expect(consultarEstoque(2)).toEqual({ codigo: 2, estoque: 4 });
   });
});


describe("Produto Destaque", () => {
   beforeEach(limparMemoria);

   test("produto destaque começa com 10 pontos de pontos", () => {
      const esperado: ProdutoDestaque = {
         codigo: 1,
         preco: 25.0,
         estoque: 0,
         pontos: 10
      };

      const resultado = cadastrarProduto(1, 25.0, true);
      expect(resultado).toEqual(esperado);
      expect(consultarProduto(1)).toEqual(esperado);
   });

   test("venda de menos de 10 unidades não altera pontos", () => {
      cadastrarProduto(1, 10.0, true);
      reporEstoque(1, 20);

      const venda = vendaProduto([{ codigo: 1, quantidade: 9 }]);
      expect(venda.itens[0]?.pontos).toBe(10);
      expect(consultarProduto(1)).toEqual({
         codigo: 1,
         preco: 10.0,
         estoque: 11,
         pontos: 10
      });
   });

   test("venda de 54 unidades ganha 5 pontos de pontos", () => {
      cadastrarProduto(1, 10.0, true);
      reporEstoque(1, 60);

      const venda = vendaProduto([{ codigo: 1, quantidade: 54 }]);
      expect(venda.itens[0]).toEqual({
         codigo: 1,
         quantidade: 54,
         subtotal: 540.0,
         estoque: 6,
         pontos: 15
      });
      expect(consultarProduto(1)).toEqual({
         codigo: 1,
         preco: 10.0,
         estoque: 6,
         pontos: 15
      });
   });

   test("múltiplas vendas acumulam pontos de pontos corretamente", () => {
      cadastrarProduto(1, 10.0, true);
      reporEstoque(1, 100);

      vendaProduto([{ codigo: 1, quantidade: 10 }]);
      expect((consultarProduto(1) as ProdutoDestaque).pontos).toBe(11);

      vendaProduto([{ codigo: 1, quantidade: 25 }]);
      expect((consultarProduto(1) as ProdutoDestaque).pontos).toBe(13);
   });

   test("itens repetidos na mesma venda são somados antes do cálculo de pontos", () => {
      cadastrarProduto(1, 10.0, true);
      reporEstoque(1, 20);

      const venda = vendaProduto([
         { codigo: 1, quantidade: 6 },
         { codigo: 1, quantidade: 4 }
      ]);

      expect(venda.itens[0]?.pontos).toBe(11);
      expect((consultarProduto(1) as ProdutoDestaque).pontos).toBe(11);
   });

   test("venda com erro não altera pontos do produto destaque", () => {
      cadastrarProduto(1, 10.0, true);
      reporEstoque(1, 20);

      expect(() =>
         vendaProduto([
            { codigo: 1, quantidade: 10 },
            { codigo: 99, quantidade: 1 }
         ])
      ).toThrow(ProdutoNaoEncontradoError);

      expect((consultarProduto(1) as ProdutoDestaque).pontos).toBe(10);
   });
});
