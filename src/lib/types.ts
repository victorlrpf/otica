export type StatusPedido = "producao" | "pronto" | "entregue" | "cancelado";

export type FormaPagamento = "pix" | "dinheiro" | "credito" | "debito" | "boleto";

export type StatusPagamento = "pago" | "pendente" | "cancelado";

export type StatusBoleto = "aberto" | "pago" | "cancelado";

export interface Cliente {
  nome: string;
  cpf: string;
  telefone: string;
  endereco?: string;
}

export interface Grau {
  esferico: string;
  cilindrico: string;
  eixo: string;
}

export interface Receita {
  od: Grau;
  oe: Grau;
  adicao: string;
  dnp: string;
  medico: string;
}

export interface Pedido {
  id: string;
  numero: number;
  cliente: Cliente;
  armacao: string;
  valorArmacao: number;
  lentes: string;
  valorLentes: number;
  /** Desconto em % sobre armação + lentes */
  descontoPercentual: number;
  /** Desconto em R$ (a porcentagem aplicada sobre armação + lentes) */
  desconto: number;
  /** Calculado no banco: armação + lentes − desconto */
  valorTotal: number;
  receita: Receita;
  dataPedido: string; // yyyy-mm-dd
  previsaoEntrega: string;
  status: StatusPedido;
  dataPronto?: string;
  dataRetirada?: string;
  retiradoPor?: string;
  observacoes: string;
}

export interface Pagamento {
  id: string;
  pedidoId: string;
  valor: number;
  forma: FormaPagamento;
  /** Vezes no cartão de crédito; 1 nas outras formas */
  parcelas: number;
  data: string;
  status: StatusPagamento;
  boletoId?: string;
  observacao: string;
}

export interface Boleto {
  id: string;
  pedidoId: string;
  pagamentoId?: string;
  nossoNumero: string;
  parcela: number;
  totalParcelas: number;
  valor: number;
  emissao: string;
  vencimento: string;
  codigoBarras: string;
  linhaDigitavel: string;
  status: StatusBoleto;
  dataPagamento?: string;
  sacado: Cliente;
}

export interface Dados {
  pedidos: Pedido[];
  pagamentos: Pagamento[];
  boletos: Boleto[];
}
