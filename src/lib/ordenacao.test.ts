import { describe, expect, it } from "vitest";
import { ordenarCategorias, ordenarPorNome } from "./ordenacao";

const PRIORIDADE = ["Natal", "Final de Ano"];

describe("ordenarCategorias", () => {
  it("põe as campanhas na frente, na ordem da lista de prioridade", () => {
    expect(ordenarCategorias(["Bebidas", "Final de Ano", "Temaki", "Natal"], PRIORIDADE, {})).toEqual([
      "Natal",
      "Final de Ano",
      "Bebidas",
      "Temaki",
    ]);
  });

  it("ignora campanha que não tem item no cardápio", () => {
    expect(ordenarCategorias(["Bebidas", "Temaki"], PRIORIDADE, {})).toEqual(["Bebidas", "Temaki"]);
  });

  it("cola a categoria logo depois da vizinha", () => {
    const cats = ["Bebidas", "Combos", "Porções", "Refrigerantes Coreanos", "Temaki"];
    expect(ordenarCategorias(cats, [], { "Refrigerantes Coreanos": "Bebidas" })).toEqual([
      "Bebidas",
      "Refrigerantes Coreanos",
      "Combos",
      "Porções",
      "Temaki",
    ]);
  });

  it("cola mesmo quando a categoria vem antes da vizinha", () => {
    const cats = ["Refrigerantes Coreanos", "Combos", "Bebidas"];
    expect(ordenarCategorias(cats, [], { "Refrigerantes Coreanos": "Bebidas" })).toEqual([
      "Combos",
      "Bebidas",
      "Refrigerantes Coreanos",
    ]);
  });

  it("não mexe quando a vizinha não está no cardápio", () => {
    const cats = ["Refrigerantes Coreanos", "Temaki"];
    expect(ordenarCategorias(cats, [], { "Refrigerantes Coreanos": "Bebidas" })).toEqual(cats);
  });

  it("não se perde se alguém colar uma categoria nela mesma", () => {
    const cats = ["Bebidas", "Temaki"];
    expect(ordenarCategorias(cats, [], { Bebidas: "Bebidas" })).toEqual(cats);
  });

  it("mantém a prioridade mesmo com a colagem", () => {
    const cats = ["Bebidas", "Refrigerantes Coreanos", "Natal"];
    expect(ordenarCategorias(cats, PRIORIDADE, { "Refrigerantes Coreanos": "Bebidas" })).toEqual([
      "Natal",
      "Bebidas",
      "Refrigerantes Coreanos",
    ]);
  });
});

describe("ordenarPorNome", () => {
  it("ordena números como número, não como texto (o bug do Combo 5/40)", () => {
    const itens = [
      { categoria: "Combos", nome: "Combo 40 peças" },
      { categoria: "Combos", nome: "Combo 5 peças" },
      { categoria: "Combos", nome: "Combo 20 peças" },
    ];
    expect(ordenarPorNome(itens).map((i) => i.nome)).toEqual([
      "Combo 5 peças",
      "Combo 20 peças",
      "Combo 40 peças",
    ]);
  });

  it("agrupa por categoria antes de olhar o nome", () => {
    const itens = [
      { categoria: "Peças Hot", nome: "Hot A" },
      { categoria: "Bebidas", nome: "Água" },
      { categoria: "Bebidas", nome: "Coca-Cola" },
    ];
    expect(ordenarPorNome(itens).map((i) => i.categoria)).toEqual(["Bebidas", "Bebidas", "Peças Hot"]);
  });

  it("não muta o array original", () => {
    const itens = [
      { categoria: "Combos", nome: "Combo 40 peças" },
      { categoria: "Combos", nome: "Combo 5 peças" },
    ];
    const original = [...itens];
    ordenarPorNome(itens);
    expect(itens).toEqual(original);
  });
});
