import { describe, expect, it } from "vitest";
import { diaCurto, diasDoPeriodo, resolverPeriodo } from "./periodoFinanceiro";

/** 26/11/2026, 15h em Brasília — quinta-feira no meio do mês. */
const HOJE = new Date("2026-11-26T18:00:00.000Z");

describe("resolverPeriodo", () => {
  it("abre em hoje quando a URL não pede nada", () => {
    const p = resolverPeriodo({}, HOJE);
    expect(p).toMatchObject({ chave: "hoje", de: "2026-11-26", ate: "2026-11-26", label: "hoje" });
  });

  it("cai em hoje quando o atalho da URL não existe", () => {
    expect(resolverPeriodo({ periodo: "decada" }, HOJE).chave).toBe("hoje");
  });

  it("ontem é um dia só, não o intervalo até hoje", () => {
    const p = resolverPeriodo({ periodo: "ontem" }, HOJE);
    expect(p.de).toBe("2026-11-25");
    expect(p.ate).toBe("2026-11-25");
  });

  it("conta hoje dentro dos atalhos de N dias", () => {
    // 7 dias = hoje e os seis anteriores (20 a 26), não 19 a 26.
    expect(resolverPeriodo({ periodo: "7" }, HOJE)).toMatchObject({ de: "2026-11-20", ate: "2026-11-26" });
    expect(resolverPeriodo({ periodo: "30" }, HOJE)).toMatchObject({ de: "2026-10-28", ate: "2026-11-26" });
    expect(resolverPeriodo({ periodo: "90" }, HOJE).de).toBe("2026-08-29");
  });

  it("este mês vai do dia 1 até hoje", () => {
    expect(resolverPeriodo({ periodo: "mes" }, HOJE)).toMatchObject({ de: "2026-11-01", ate: "2026-11-26" });
  });

  it("mês passado pega o mês inteiro, não os últimos 30 dias", () => {
    expect(resolverPeriodo({ periodo: "mes-passado" }, HOJE)).toMatchObject({ de: "2026-10-01", ate: "2026-10-31" });
  });

  it("mês passado em janeiro volta pra dezembro do ano anterior", () => {
    const janeiro = new Date("2027-01-10T15:00:00.000Z");
    expect(resolverPeriodo({ periodo: "mes-passado" }, janeiro)).toMatchObject({
      de: "2026-12-01",
      ate: "2026-12-31",
    });
  });

  it("acha o último dia de fevereiro em ano bissexto", () => {
    const marco = new Date("2028-03-10T15:00:00.000Z");
    expect(resolverPeriodo({ periodo: "mes-passado" }, marco).ate).toBe("2028-02-29");
  });

  it("data escolhida na mão ganha do atalho", () => {
    const p = resolverPeriodo({ periodo: "30", de: "2026-11-01", ate: "2026-11-15" }, HOJE);
    expect(p).toMatchObject({ chave: "custom", de: "2026-11-01", ate: "2026-11-15", label: "01/11 a 15/11" });
  });

  it("completa o intervalo quando só uma das datas vem preenchida", () => {
    expect(resolverPeriodo({ de: "2026-11-10" }, HOJE)).toMatchObject({ de: "2026-11-10", ate: "2026-11-10" });
    expect(resolverPeriodo({ ate: "2026-11-10" }, HOJE)).toMatchObject({ de: "2026-11-10", ate: "2026-11-10" });
  });

  it("inverte datas trocadas em vez de devolver um período vazio", () => {
    expect(resolverPeriodo({ de: "2026-11-20", ate: "2026-11-05" }, HOJE)).toMatchObject({
      de: "2026-11-05",
      ate: "2026-11-20",
    });
  });
});

describe("diasDoPeriodo", () => {
  it("inclui as duas pontas", () => {
    expect(diasDoPeriodo("2026-11-24", "2026-11-26")).toEqual(["2026-11-24", "2026-11-25", "2026-11-26"]);
  });

  it("devolve um dia só quando começo e fim são iguais", () => {
    expect(diasDoPeriodo("2026-11-26", "2026-11-26")).toEqual(["2026-11-26"]);
  });

  it("atravessa a virada de mês", () => {
    expect(diasDoPeriodo("2026-10-30", "2026-11-02")).toEqual([
      "2026-10-30",
      "2026-10-31",
      "2026-11-01",
      "2026-11-02",
    ]);
  });

  it("não devolve nada quando o fim vem antes do começo", () => {
    expect(diasDoPeriodo("2026-11-26", "2026-11-20")).toEqual([]);
  });

  it("para no limite pra um intervalo absurdo não virar milhares de barras", () => {
    expect(diasDoPeriodo("2000-01-01", "2026-11-26").length).toBe(120);
  });
});

describe("diaCurto", () => {
  it("vira DD/MM", () => {
    expect(diaCurto("2026-11-05")).toBe("05/11");
  });
});
