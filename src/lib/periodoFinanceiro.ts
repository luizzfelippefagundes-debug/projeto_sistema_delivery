import { getHojeISO } from "./data";

/** Períodos prontos do Financeiro. "custom" não aparece como atalho: é o que
 * sobra quando a dona escolhe as datas na mão. */
export type ChavePeriodo =
  | "hoje"
  | "ontem"
  | "7"
  | "15"
  | "30"
  | "90"
  | "mes"
  | "mes-passado"
  | "custom";

export const ATALHOS: { chave: ChavePeriodo; label: string }[] = [
  { chave: "hoje", label: "Hoje" },
  { chave: "ontem", label: "Ontem" },
  { chave: "7", label: "7 dias" },
  { chave: "15", label: "15 dias" },
  { chave: "30", label: "30 dias" },
  { chave: "90", label: "90 dias" },
  { chave: "mes", label: "Este mês" },
  { chave: "mes-passado", label: "Mês passado" },
];

export interface Periodo {
  chave: ChavePeriodo;
  /** AAAA-MM-DD, no fuso de Brasília. */
  de: string;
  ate: string;
  /** Como o período aparece nos títulos ("últimos 7 dias"). */
  label: string;
}

function doisDigitos(n: number) {
  return String(n).padStart(2, "0");
}

function isoMenosDias(dias: number, hoje: Date) {
  const d = new Date(hoje);
  d.setDate(d.getDate() - dias);
  return getHojeISO(d);
}

function diasNoMes(ano: number, mes: number) {
  return new Date(Date.UTC(ano, mes, 0)).getUTCDate();
}

/** AAAA-MM-DD -> DD/MM */
export function diaCurto(iso: string) {
  const [, mes, dia] = iso.split("-");
  return `${dia}/${mes}`;
}

/** Decide o intervalo a partir do que veio na URL. Datas escolhidas na mão
 * ganham do atalho — é o jeito de a dona sair dos prontos sem precisar de um
 * botão "personalizado". */
export function resolverPeriodo(
  sp: { periodo?: string; de?: string; ate?: string },
  hoje: Date = new Date(),
): Periodo {
  const hojeIso = getHojeISO(hoje);

  if (sp.de || sp.ate) {
    const de = sp.de || sp.ate!;
    const ate = sp.ate || sp.de!;
    // Datas trocadas (de > até) não devolvem nada: inverte em vez de mostrar
    // um período vazio que parece bug.
    const [inicio, fim] = de <= ate ? [de, ate] : [ate, de];
    return {
      chave: "custom",
      de: inicio,
      ate: fim,
      label: inicio === fim ? diaCurto(inicio) : `${diaCurto(inicio)} a ${diaCurto(fim)}`,
    };
  }

  const chave = (ATALHOS.find((a) => a.chave === sp.periodo)?.chave ?? "hoje") as ChavePeriodo;

  switch (chave) {
    case "ontem": {
      const ontem = isoMenosDias(1, hoje);
      return { chave, de: ontem, ate: ontem, label: "ontem" };
    }
    case "7":
    case "15":
    case "30":
    case "90": {
      const dias = Number(chave);
      // Inclui hoje na conta: "7 dias" são hoje e os seis anteriores.
      return { chave, de: isoMenosDias(dias - 1, hoje), ate: hojeIso, label: `últimos ${dias} dias` };
    }
    case "mes": {
      const [ano, mes] = hojeIso.split("-").map(Number);
      return { chave, de: `${ano}-${doisDigitos(mes)}-01`, ate: hojeIso, label: "este mês" };
    }
    case "mes-passado": {
      const [ano, mes] = hojeIso.split("-").map(Number);
      const anoAnt = mes === 1 ? ano - 1 : ano;
      const mesAnt = mes === 1 ? 12 : mes - 1;
      return {
        chave,
        de: `${anoAnt}-${doisDigitos(mesAnt)}-01`,
        ate: `${anoAnt}-${doisDigitos(mesAnt)}-${doisDigitos(diasNoMes(anoAnt, mesAnt))}`,
        label: "mês passado",
      };
    }
    default:
      return { chave: "hoje", de: hojeIso, ate: hojeIso, label: "hoje" };
  }
}

/** Meio-dia pra atravessar o período sem esbarrar em virada de fuso — quem
 * encosta nas bordas do dia é o `inicioDoDia`/`fimDoDia` da consulta. */
export function dataDoDia(iso: string) {
  return new Date(`${iso}T12:00:00.000-03:00`);
}

/** Todos os dias do intervalo, inclusive os sem venda: sem eles o gráfico
 * emenda uma segunda na quarta e esconde o dia parado. */
export function diasDoPeriodo(de: string, ate: string, limite = 120): string[] {
  const dias: string[] = [];
  const fim = dataDoDia(ate).getTime();
  let atual = dataDoDia(de);
  while (atual.getTime() <= fim && dias.length < limite) {
    dias.push(getHojeISO(atual));
    const proximo = new Date(atual);
    proximo.setDate(proximo.getDate() + 1);
    atual = proximo;
  }
  return dias;
}
