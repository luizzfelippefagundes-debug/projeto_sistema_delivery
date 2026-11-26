"use client";

import { Bar, BarChart, CartesianGrid, XAxis } from "recharts";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { ChartContainer, ChartTooltip, ChartTooltipContent, type ChartConfig } from "@/components/ui/chart";
import { fmtBRL } from "@/lib/data";

const chartConfig = {
  valor: { label: "Faturado", color: "var(--color-primary)" },
} satisfies ChartConfig;

export interface DiaFaturado {
  /** AAAA-MM-DD */
  dia: string;
  rotulo: string;
  valor: number;
  pedidos: number;
}

export default function FaturamentoPorDiaChart({ dias, label }: { dias: DiaFaturado[]; label: string }) {
  if (dias.length < 2) return null;

  const melhor = dias.reduce((a, b) => (b.valor > a.valor ? b : a));
  const comVenda = dias.filter((d) => d.valor > 0).length;
  const media = comVenda ? dias.reduce((s, d) => s + d.valor, 0) / comVenda : 0;

  return (
    <Card>
      <CardHeader>
        <CardTitle className="text-sm text-muted-foreground">Faturamento por dia — {label}</CardTitle>
      </CardHeader>
      <CardContent className="flex flex-col gap-4">
        <div className="grid grid-cols-2 gap-4">
          <div className="flex flex-col gap-1 rounded-lg border border-border p-3">
            <span className="text-xs font-semibold uppercase tracking-wide text-muted-foreground">Melhor dia</span>
            <span className="num font-heading text-lg font-semibold">{fmtBRL(melhor.valor)}</span>
            <span className="text-xs text-muted-foreground">{melhor.rotulo}</span>
          </div>
          <div className="flex flex-col gap-1 rounded-lg border border-border p-3">
            <span className="text-xs font-semibold uppercase tracking-wide text-muted-foreground">
              Média por dia aberto
            </span>
            <span className="num font-heading text-lg font-semibold">{fmtBRL(media)}</span>
            <span className="text-xs text-muted-foreground">
              {comVenda} de {dias.length} dias com venda
            </span>
          </div>
        </div>

        <ChartContainer config={chartConfig} className="aspect-auto h-[200px] w-full">
          <BarChart data={dias} margin={{ left: 0, right: 0 }}>
            <CartesianGrid vertical={false} />
            <XAxis
              dataKey="rotulo"
              tickLine={false}
              axisLine={false}
              tickMargin={8}
              /* Com 30 ou 90 barras os rótulos viram borrão: o recharts corta
               * sozinho os que não cabem, mantendo o primeiro e o último. */
              interval="preserveStartEnd"
              minTickGap={24}
            />
            <ChartTooltip
              cursor={false}
              content={
                <ChartTooltipContent
                  labelKey="rotulo"
                  nameKey="valor"
                  formatter={(value, _nome, item) => (
                    <span className="flex w-full justify-between gap-3">
                      <span>{fmtBRL(Number(value))}</span>
                      <span className="text-muted-foreground">
                        {item?.payload?.pedidos ?? 0} pedido{item?.payload?.pedidos === 1 ? "" : "s"}
                      </span>
                    </span>
                  )}
                />
              }
            />
            <Bar dataKey="valor" fill="var(--color-valor)" radius={4} />
          </BarChart>
        </ChartContainer>
      </CardContent>
    </Card>
  );
}
