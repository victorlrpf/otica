import { CodigoDeBarras } from "@/components/CodigoDeBarras";
import { empresa } from "@/lib/config";
import { brl, data } from "@/lib/format";
import type { Boleto } from "@/lib/types";

function C({
  rotulo,
  children,
  className = "",
}: {
  rotulo: string;
  children?: React.ReactNode;
  className?: string;
}) {
  return (
    <div className={`border-b border-l border-black px-1.5 py-0.5 first:border-l-0 ${className}`}>
      <div className="text-[9px] leading-tight text-zinc-600">{rotulo}</div>
      <div className="min-h-4 text-xs font-medium leading-tight">{children}</div>
    </div>
  );
}

function Cabecalho({ boleto }: { boleto: Boleto }) {
  return (
    <div className="flex items-end border-b-2 border-black pb-1">
      <div className="w-44 pr-2 text-sm font-bold">{empresa.bancoNome}</div>
      <div className="border-x-2 border-black px-3 text-lg font-bold">
        {empresa.banco}-{bancoDV(empresa.banco)}
      </div>
      <div className="flex-1 pl-3 text-right font-mono text-[13px] font-semibold tracking-tight">
        {boleto.linhaDigitavel}
      </div>
    </div>
  );
}

function bancoDV(banco: string) {
  // DV do código do banco (módulo 11) só para exibição
  const pesos = [4, 3, 2];
  const s = banco
    .padStart(3, "0")
    .split("")
    .reduce((a, n, i) => a + Number(n) * pesos[i], 0);
  const r = 11 - (s % 11);
  return r >= 10 ? "0" : String(r);
}

/** O boleto ainda não é registrado no banco: a faixa evita que alguém tente pagar. */
function FaixaDemonstracao() {
  // borda e texto pretos: o navegador costuma tirar as cores de fundo ao imprimir
  return (
    <div className="mb-2 border-2 border-black py-1 text-center text-sm font-bold uppercase tracking-widest">
      Demonstração – não pagar
    </div>
  );
}

export function BoletoImpresso({ boleto }: { boleto: Boleto }) {
  const sacado = boleto.sacado;
  const agCodigo = `${empresa.agencia}/${empresa.conta}`;
  const nn = `${empresa.carteira}/${boleto.nossoNumero}`;
  return (
    <div className="mx-auto w-full min-w-[680px] max-w-[780px] break-inside-avoid bg-white p-4 text-black print:p-0">
      {/* Recibo do pagador */}
      <FaixaDemonstracao />
      <div className="mb-1 text-right text-[10px] font-semibold uppercase">Recibo do pagador</div>
      <Cabecalho boleto={boleto} />
      <div className="grid grid-cols-[3fr_1fr_1fr_1.3fr]">
        <C rotulo="Beneficiário">
          {empresa.nome} — CNPJ {empresa.cnpj}
        </C>
        <C rotulo="Agência/Código">{agCodigo}</C>
        <C rotulo="Vencimento">{data(boleto.vencimento)}</C>
        <C rotulo="Valor do documento">{brl(boleto.valor)}</C>
      </div>
      <div className="grid grid-cols-[3fr_1fr_1fr_1.3fr]">
        <C rotulo="Pagador">{sacado.nome}</C>
        <C rotulo="Nosso número">{nn}</C>
        <C rotulo="Parcela">
          {boleto.parcela}/{boleto.totalParcelas}
        </C>
        <C rotulo="(=) Valor cobrado" />
      </div>
      <div className="mb-3 mt-1 text-right text-[9px] text-zinc-600">Autenticação mecânica</div>

      <div className="my-4 border-t border-dashed border-zinc-500" />

      {/* Ficha de compensação */}
      <FaixaDemonstracao />
      <Cabecalho boleto={boleto} />
      <div className="grid grid-cols-[4fr_1.3fr]">
        <C rotulo="Local de pagamento">Pagável em qualquer banco até o vencimento</C>
        <C rotulo="Vencimento" className="text-right">
          <span className="font-bold">{data(boleto.vencimento)}</span>
        </C>
      </div>
      <div className="grid grid-cols-[4fr_1.3fr]">
        <C rotulo="Beneficiário">
          {empresa.nome} — CNPJ {empresa.cnpj} — {empresa.endereco}
        </C>
        <C rotulo="Agência/Código beneficiário" className="text-right">
          {agCodigo}
        </C>
      </div>
      <div className="grid grid-cols-[1fr_1.2fr_0.8fr_0.5fr_1fr_1.3fr]">
        <C rotulo="Data do documento">{data(boleto.emissao)}</C>
        <C rotulo="Nº do documento">
          {boleto.nossoNumero}-{boleto.parcela}
        </C>
        <C rotulo="Espécie doc.">DM</C>
        <C rotulo="Aceite">N</C>
        <C rotulo="Data processamento">{data(boleto.emissao)}</C>
        <C rotulo="Nosso número" className="text-right">
          {nn}
        </C>
      </div>
      <div className="grid grid-cols-[1fr_1fr_0.8fr_1fr_1.2fr_1.3fr]">
        <C rotulo="Uso do banco" />
        <C rotulo="Carteira">{empresa.carteira}</C>
        <C rotulo="Espécie">R$</C>
        <C rotulo="Quantidade" />
        <C rotulo="Valor" />
        <C rotulo="(=) Valor do documento" className="text-right">
          <span className="font-bold">{brl(boleto.valor)}</span>
        </C>
      </div>
      <div className="grid grid-cols-[4fr_1.3fr]">
        <div className="border-b border-black px-1.5 py-0.5">
          <div className="text-[9px] text-zinc-600">Instruções (texto de responsabilidade do beneficiário)</div>
          <div className="text-xs leading-snug">
            Não receber após 30 dias do vencimento.
            <br />
            Após o vencimento cobrar multa de 2% e juros de 1% ao mês.
            <br />
            Referente a óculos — parcela {boleto.parcela} de {boleto.totalParcelas}.
          </div>
        </div>
        <div className="grid">
          <C rotulo="(-) Desconto/Abatimento" />
          <C rotulo="(+) Mora/Multa" />
          <C rotulo="(=) Valor cobrado" />
        </div>
      </div>
      <div className="border-b border-black px-1.5 py-1">
        <div className="text-[9px] text-zinc-600">Pagador</div>
        <div className="text-xs font-medium">
          {sacado.nome} {sacado.cpf && `— CPF ${sacado.cpf}`}
        </div>
        {sacado.endereco && <div className="text-xs">{sacado.endereco}</div>}
      </div>
      <div className="flex items-start justify-between pt-3">
        <CodigoDeBarras codigo={boleto.codigoBarras} />
        <div className="text-right text-[9px] text-zinc-600">
          Autenticação mecânica
          <br />
          <span className="font-semibold text-black">Ficha de compensação</span>
        </div>
      </div>
    </div>
  );
}
