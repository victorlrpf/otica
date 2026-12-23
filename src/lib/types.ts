export type StatusPedido = "producao" | "pronto" | "entregue" | "cancelado";

export type FormaPagamento =
  | "dinheiro"
  | "pix"
  | "cartao_credito"
  | "cartao_debito"
  | "boleto";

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
  lentes: string;
  receita: Receita;
  valorTotal: number;
  dataPedido: string; // ISO yyyy-mm-dd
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
  parcelas: number;
  data: string;
  status: StatusPagamento;
  boletoId?: string;
  observacao: string;
}

export interface Boleto {
  id: string;
  pedidoId: string;
  pagamentoId: string;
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
  proximoPedido: number;
  proximoNossoNumero: number;
}
