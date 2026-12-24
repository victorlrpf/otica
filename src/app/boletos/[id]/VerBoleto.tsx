"use client";

import Link from "next/link";
import { useParams } from "next/navigation";
import { useState } from "react";
import { BoletoImpresso } from "@/components/BoletoImpresso";
import { Botao, Carregando, Input, Selo, Vazio, classeBotao } from "@/components/ui";
import { corStatusBoleto, data, hojeISO, nomeStatusBoleto } from "@/lib/format";
import { baixarBoleto, cancelarBoleto, statusBoleto, useDados } from "@/lib/store";

export function VerBoleto() {
  const { id } = useParams<{ id: string }>();
  const d = useDados();
  const [copiado, setCopiado] = useState(false);
  const [dataPg, setDataPg] = useState(hojeISO());
  if (!d) return <Carregando />;

  const b = d.boletos.find((x) => x.id === id);
  if (!b) return <Vazio>Boleto não encontrado.</Vazio>;
  const st = statusBoleto(b);

  async function copiar() {
    await navigator.clipboard.writeText(b!.linhaDigitavel.replace(/\D/g, ""));
    setCopiado(true);
    setTimeout(() => setCopiado(false), 2000);
  }

  return (
    <>
      <div className="mb-6 flex flex-wrap items-center justify-between gap-3 print:hidden">
        <div>
          <h1 className="flex items-center gap-2 text-2xl font-semibold">
            Boleto {b.nossoNumero}
            <Selo cor={corStatusBoleto[st]}>{nomeStatusBoleto[st]}</Selo>
          </h1>
          <p className="text-sm text-zinc-500">
            <Link href={`/pedidos/${b.pedidoId}`} className="hover:underline">
              Ver pedido
            </Link>
            {b.totalParcelas > 1 && (
              <>
                {" · "}
                <Link href={`/boletos/carne?pedido=${b.pedidoId}`} className="hover:underline">
                  Ver carnê completo
                </Link>
              </>
            )}
            {b.dataPagamento && ` · pago em ${data(b.dataPagamento)}`}
          </p>
        </div>
        <div className="flex flex-wrap items-center gap-2">
          <Botao variante="secundario" onClick={copiar}>
            {copiado ? "Copiado!" : "Copiar linha digitável"}
          </Botao>
          <Botao variante="secundario" onClick={() => window.print()}>
            Imprimir / PDF
          </Botao>
          {b.status === "aberto" && (
            <>
              <Input type="date" value={dataPg} onChange={(e) => setDataPg(e.target.value)} className="w-40" />
              <Botao variante="sucesso" onClick={() => baixarBoleto(b.id, dataPg)}>
                Dar baixa (pago)
              </Botao>
              <Botao variante="perigo" onClick={() => confirm("Cancelar este boleto?") && cancelarBoleto(b.id)}>
                Cancelar
              </Botao>
            </>
          )}
          <Link href="/boletos" className={classeBotao("secundario")}>
            Voltar
          </Link>
        </div>
      </div>

      <p className="mb-4 rounded-lg bg-amber-50 px-4 py-2 text-xs text-amber-800 print:hidden">
        Boleto gerado localmente (sem registro no banco). Para que seja pago na rede bancária, ele
        precisa ser registrado no banco ou num emissor de boletos — veja o README.
      </p>

      <div className="overflow-x-auto rounded-xl border border-zinc-200 bg-white shadow-sm print:overflow-visible print:rounded-none print:border-0 print:shadow-none">
        <BoletoImpresso boleto={b} />
      </div>
    </>
  );
}
