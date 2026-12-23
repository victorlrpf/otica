// Dados da ótica (cedente) usados no boleto.
// Ajuste via variáveis NEXT_PUBLIC_* na Vercel ou edite os valores padrão.
export const empresa = {
  nome: process.env.NEXT_PUBLIC_EMPRESA_NOME ?? "Ótica Visão Clara",
  cnpj: process.env.NEXT_PUBLIC_EMPRESA_CNPJ ?? "00.000.000/0001-00",
  endereco:
    process.env.NEXT_PUBLIC_EMPRESA_ENDERECO ?? "Rua Exemplo, 123 - Centro",
  banco: process.env.NEXT_PUBLIC_BOLETO_BANCO ?? "341",
  bancoNome: process.env.NEXT_PUBLIC_BOLETO_BANCO_NOME ?? "Banco Itaú S.A.",
  agencia: process.env.NEXT_PUBLIC_BOLETO_AGENCIA ?? "1234",
  conta: process.env.NEXT_PUBLIC_BOLETO_CONTA ?? "12345",
  carteira: process.env.NEXT_PUBLIC_BOLETO_CARTEIRA ?? "109",
};
