export const dynamic = "force-dynamic";

import Link from "next/link";
import EnderecoLojaCard from "@/components/EnderecoLojaCard";
import FaturamentoPorDiaChart, { type DiaFaturado } from "@/components/FaturamentoPorDiaChart";
import HorarioFuncionamentoCard from "@/components/HorarioFuncionamentoCard";
import FecharCaixaButton from "@/components/FecharCaixaButton";
import OrigemChart, { type ResumoOrigem } from "@/components/OrigemChart";
import TaxasMaquininhaCard from "@/components/TaxasMaquininhaCard";
import ZonasEntregaManager from "@/components/ZonasEntregaManager";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { getConfiguracoes } from "@/db/queries/configuracoes";
import { getZonasEntrega } from "@/db/queries/entrega";
import { getUltimoFechamento } from "@/db/queries/fechamentos";
import { getPedidosFiltrados } from "@/db/queries/pedidos";
import { fmtBRL, fmtHora, getHojeISO } from "@/lib/data";
import { contaComoFaturamento } from "@/lib/faturamento";
import { requireFuncionarioAccess } from "@/lib/funcionarioAuth";
import { ATALHOS, dataDoDia, diaCurto, diasDoPeriodo, resolverPeriodo } from "@/lib/periodoFinanceiro";
import { taxasDeConfig } from "@/lib/taxaMaquininha";
import type { Origem, OrderStatus, Pagamento } from "@/lib/types";

const PAGAMENTOS: { valor: Pagamento; label: string }[] = [
  { valor: "dinheiro", label: "Dinheiro" },
  { valor: "cartao", label: "Cartão" },
  { valor: "pix", label: "Pix" },
];

function campoClass() {
  return "rounded-md border border-input bg-background px-3 py-2 text-sm";
}

type PedidoResumo = {
  origem: Origem;
  total: number;
  formaPagamento: Pagamento | null;
  status: OrderStatus;
  criadoEm: Date;
};

function resumoPeriodo(pedidos: PedidoResumo[]) {
  const porForma: Record<Pagamento, number> = { dinheiro: 0, cartao: 0, pix: 0 };
  const faturados = pedidos.filter(contaComoFaturamento);
  let faturamento = 0;
  for (const p of faturados) faturamento += p.total;
  for (const p of faturados) {
    if (p.formaPagamento) porForma[p.formaPagamento] += p.total;
  }
  const ticketMedio = faturados.length ? faturamento / faturados.length : 0;

  const porOrigem: Record<Origem, ResumoOrigem> = {
    salao: { quantidade: 0, valor: 0 },
    delivery: { quantidade: 0, valor: 0 },
  };
  for (const p of faturados) {
    porOrigem[p.origem].quantidade += 1;
    porOrigem[p.origem].valor += p.total;
  }

  return { porForma, faturamento, ticketMedio, quantidade: pedidos.length, porOrigem };
}

/** Faturamento dia a dia do período, com os dias parados zerados. */
function faturamentoPorDia(pedidos: PedidoResumo[], de: string, ate: string): DiaFaturado[] {
  const porDia = new Map<string, { valor: number; pedidos: number }>();
  for (const p of pedidos.filter(contaComoFaturamento)) {
    const dia = getHojeISO(p.criadoEm);
    const atual = porDia.get(dia) ?? { valor: 0, pedidos: 0 };
    atual.valor += p.total;
    atual.pedidos += 1;
    porDia.set(dia, atual);
  }
  return diasDoPeriodo(de, ate).map((dia) => ({
    dia,
    rotulo: diaCurto(dia),
    valor: porDia.get(dia)?.valor ?? 0,
    pedidos: porDia.get(dia)?.pedidos ?? 0,
  }));
}

function ResumoCaixa({ label, resumo }: { label: string; resumo: ReturnType<typeof resumoPeriodo> }) {
  return (
    <div className="flex flex-col gap-5">
      <Card>
        <CardHeader>
          <CardTitle className="text-sm text-muted-foreground">Recebido — {label}</CardTitle>
        </CardHeader>
        <CardContent className="flex flex-col gap-3">
          <div className="flex justify-between text-sm">
            <span className="text-muted-foreground">Dinheiro</span>
            <span className="num">{fmtBRL(resumo.porForma.dinheiro)}</span>
          </div>
          <div className="flex justify-between text-sm">
            <span className="text-muted-foreground">Cartão</span>
            <span className="num">{fmtBRL(resumo.porForma.cartao)}</span>
          </div>
          <div className="flex justify-between text-sm">
            <span className="text-muted-foreground">Pix</span>
            <span className="num">{fmtBRL(resumo.porForma.pix)}</span>
          </div>
          <div className="flex justify-between border-t border-border pt-3 text-sm font-semibold">
            <span>Total recebido (pedidos concluídos)</span>
            <span className="num">
              {fmtBRL(resumo.porForma.dinheiro + resumo.porForma.cartao + resumo.porForma.pix)}
            </span>
          </div>
        </CardContent>
      </Card>

      <div className="grid grid-cols-2 gap-4 sm:grid-cols-3">
        <Card className="gap-1 py-4">
          <CardContent className="px-4">
            <p className="text-xs font-semibold uppercase tracking-wide text-muted-foreground">Faturamento</p>
            <p className="num font-heading text-xl font-semibold">{fmtBRL(resumo.faturamento)}</p>
          </CardContent>
        </Card>
        <Card className="gap-1 py-4">
          <CardContent className="px-4">
            <p className="text-xs font-semibold uppercase tracking-wide text-muted-foreground">Ticket médio</p>
            <p className="num font-heading text-xl font-semibold">{fmtBRL(resumo.ticketMedio)}</p>
          </CardContent>
        </Card>
        <Card className="gap-1 py-4">
          <CardContent className="px-4">
            <p className="text-xs font-semibold uppercase tracking-wide text-muted-foreground">Pedidos</p>
            <p className="num font-heading text-xl font-semibold">{resumo.quantidade}</p>
          </CardContent>
        </Card>
      </div>

      <OrigemChart label={label} mesa={resumo.porOrigem.salao} delivery={resumo.porOrigem.delivery} />
    </div>
  );
}

export default async function FinanceiroPage({
  searchParams,
}: {
  searchParams: Promise<{ periodo?: string; de?: string; ate?: string; origem?: string; pgto?: string }>;
}) {
  const dono = await requireFuncionarioAccess("dono");
  const sp = await searchParams;

  const periodo = resolverPeriodo(sp);
  const origem = sp.origem === "salao" || sp.origem === "delivery" ? (sp.origem as Origem) : undefined;
  const pgto = PAGAMENTOS.some((p) => p.valor === sp.pgto) ? (sp.pgto as Pagamento) : undefined;

  const [pedidosDoPeriodo, ultimoFechamento, config, zonas] = await Promise.all([
    getPedidosFiltrados(dono.restauranteId, {
      origem,
      de: dataDoDia(periodo.de),
      ate: dataDoDia(periodo.ate),
    }),
    getUltimoFechamento(dono.restauranteId),
    getConfiguracoes(dono.restauranteId),
    getZonasEntrega(dono.restauranteId),
  ]);

  /* A consulta não filtra por forma de pagamento; como os pedidos do período
   * já estão em mãos, sai mais barato peneirar aqui do que mexer na query. */
  const pedidos = pgto ? pedidosDoPeriodo.filter((p) => p.formaPagamento === pgto) : pedidosDoPeriodo;
  const resumo = resumoPeriodo(pedidos);
  const porDia = faturamentoPorDia(pedidos, periodo.de, periodo.ate);

  /* Trocar de atalho não pode derrubar a origem e a forma de pagamento que a
   * dona acabou de escolher. */
  function hrefAtalho(chave: string) {
    const params = new URLSearchParams({ periodo: chave });
    if (origem) params.set("origem", origem);
    if (pgto) params.set("pgto", pgto);
    return `/dono/financeiro?${params}`;
  }

  const filtrando = origem != null || pgto != null || periodo.chave !== "hoje";

  return (
    <div className="flex flex-col gap-6">
      <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
        <div>
          <h2 className="font-heading text-2xl font-semibold">Financeiro</h2>
          <p className="text-sm text-muted-foreground">
            {ultimoFechamento
              ? `Último fechamento: ${fmtHora(ultimoFechamento.fechadoEm.getTime())}`
              : "Nenhum fechamento ainda hoje"}
          </p>
        </div>
        <FecharCaixaButton />
      </div>

      <div className="flex flex-col gap-3">
        <div className="flex flex-wrap gap-2">
          {ATALHOS.map((a) => (
            <Link
              key={a.chave}
              href={hrefAtalho(a.chave)}
              className={`rounded-full px-3 py-1.5 text-sm font-medium transition-colors ${
                periodo.chave === a.chave
                  ? "bg-primary text-primary-foreground"
                  : "border border-border text-muted-foreground hover:bg-muted"
              }`}
            >
              {a.label}
            </Link>
          ))}
        </div>

        <form className="flex flex-wrap items-end gap-3" method="GET">
          <div className="flex flex-col gap-1">
            <label className="text-xs font-semibold uppercase tracking-wide text-muted-foreground" htmlFor="de">
              De
            </label>
            <input type="date" id="de" name="de" defaultValue={periodo.de} className={campoClass()} />
          </div>
          <div className="flex flex-col gap-1">
            <label className="text-xs font-semibold uppercase tracking-wide text-muted-foreground" htmlFor="ate">
              Até
            </label>
            <input type="date" id="ate" name="ate" defaultValue={periodo.ate} className={campoClass()} />
          </div>
          <div className="flex flex-col gap-1">
            <label className="text-xs font-semibold uppercase tracking-wide text-muted-foreground" htmlFor="origem">
              Origem
            </label>
            <select id="origem" name="origem" defaultValue={origem ?? ""} className={campoClass()}>
              <option value="">Salão e delivery</option>
              <option value="salao">Só salão</option>
              <option value="delivery">Só delivery</option>
            </select>
          </div>
          <div className="flex flex-col gap-1">
            <label className="text-xs font-semibold uppercase tracking-wide text-muted-foreground" htmlFor="pgto">
              Pagamento
            </label>
            <select id="pgto" name="pgto" defaultValue={pgto ?? ""} className={campoClass()}>
              <option value="">Todas as formas</option>
              {PAGAMENTOS.map((p) => (
                <option key={p.valor} value={p.valor}>
                  {p.label}
                </option>
              ))}
            </select>
          </div>
          <button
            type="submit"
            className="rounded-md bg-primary px-4 py-2 text-sm font-semibold text-primary-foreground"
          >
            Filtrar
          </button>
          {filtrando && (
            <Link
              href="/dono/financeiro"
              className="rounded-md border border-border px-4 py-2 text-sm font-semibold text-muted-foreground hover:bg-muted"
            >
              Limpar
            </Link>
          )}
        </form>

        <p className="text-sm text-muted-foreground">
          {periodo.de === periodo.ate ? diaCurto(periodo.de) : `${diaCurto(periodo.de)} a ${diaCurto(periodo.ate)}`}
          {origem ? ` · ${origem === "salao" ? "só salão" : "só delivery"}` : ""}
          {pgto ? ` · só ${PAGAMENTOS.find((p) => p.valor === pgto)!.label.toLowerCase()}` : ""}
        </p>
      </div>

      <ResumoCaixa label={periodo.label} resumo={resumo} />

      <FaturamentoPorDiaChart dias={porDia} label={periodo.label} />

      <Card>
        <CardHeader>
          <CardTitle className="text-sm text-muted-foreground">Meta de faturamento do mês</CardTitle>
        </CardHeader>
        <CardContent>
          <p className="font-heading text-lg">
            {config?.metaFaturamentoMensal ? fmtBRL(config.metaFaturamentoMensal) : "Não definida"}
          </p>
        </CardContent>
      </Card>

      <TaxasMaquininhaCard taxasAtuais={taxasDeConfig(config)} />
      <HorarioFuncionamentoCard horariosAtuais={config?.horarios ?? null} />
      <EnderecoLojaCard enderecoAtual={config?.enderecoLoja ?? null} />
      <ZonasEntregaManager zonas={zonas} />
    </div>
  );
}
