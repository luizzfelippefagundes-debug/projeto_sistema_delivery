/** Ordem alfabética pura bagunça nomes com número (ex: "Combo 5 peças"
 * cai entre "Combo 40" e "Combo 50", porque compara caractere a
 * caractere). `numeric: true` faz o "5" vencer o "15", que vence o "40",
 * na ordem que faz sentido pra quem tá lendo o cardápio. */
export function ordenarPorNome<T extends { categoria: string; nome: string }>(itens: T[]): T[] {
  return [...itens].sort(
    (a, b) =>
      a.categoria.localeCompare(b.categoria, "pt-BR") || a.nome.localeCompare(b.nome, "pt-BR", { numeric: true }),
  );
}

/** Categorias que o cliente procura coladas em outra: o refrigerante coreano
 * é bebida, e sozinho no alfabeto ia parar lá embaixo, longe das Bebidas. */
export const CATEGORIAS_COLADAS: Record<string, string> = {
  "Refrigerantes Coreanos": "Bebidas",
};

/** Ordem das categorias no cardápio: a campanha da vez primeiro (é pra onde o
 * banner manda), o resto na ordem em que já vinha, e as coladas logo depois
 * da sua vizinha. */
export function ordenarCategorias(
  categorias: string[],
  prioridade: string[],
  coladas: Record<string, string> = CATEGORIAS_COLADAS,
): string[] {
  const ordem = [
    ...prioridade.filter((cat) => categorias.includes(cat)),
    ...categorias.filter((cat) => !prioridade.includes(cat)),
  ];

  for (const [cat, vizinha] of Object.entries(coladas)) {
    if (!ordem.includes(cat) || !ordem.includes(vizinha) || cat === vizinha) continue;
    ordem.splice(ordem.indexOf(cat), 1);
    ordem.splice(ordem.indexOf(vizinha) + 1, 0, cat);
  }

  return ordem;
}
