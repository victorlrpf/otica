# Ótica — Gestão

Front-end em Next.js 16 (App Router, TypeScript, Tailwind) para gerenciar uma ótica:

- **Óculos (pedidos)**: cliente, receita (OD/OE, adição, DNP), armação, lentes, valor e previsão de entrega. Status: em produção → pronto → entregue.
- **Retirada**: lista de óculos prontos, conferência e registro de quem retirou. Avisa se ainda há saldo e permite receber na hora.
- **Login e níveis de acesso**: administrador (tudo, inclusive usuários) e atendente (pedidos, retirada, pagamentos, boletos).
- **Usuários**: o admin cria usuários com senha inicial, troca o nível, ativa/desativa e redefine senha.
- **Valor do produto**: valor da armação + valor das lentes − desconto (calculado no banco).
- **Pagamentos**: Pix, dinheiro, cartão (crédito em até 12x ou débito, passado na maquininha da loja) e boleto bancário; estorno; resumo do mês por forma de pagamento.
- **Impressão**: ordem de serviço para o laboratório (sem valores nem CPF) e recibo do cliente com valor por extenso.
- **Boletos**: boleto único ou carnê (até 12 parcelas mensais), linha digitável e código de barras no padrão FEBRABAN (com o fator de vencimento novo, de 2025), impressão/PDF, baixa e cancelamento.

## Rodar localmente

```bash
npm install
npm run dev
```

Copie `.env.example` para `.env.local` e preencha. Abra http://localhost:3000: sem nenhum usuário no banco, a tela de login oferece **Criar o primeiro administrador**.

### Supabase

- Projeto `otica` (região São Paulo). O esquema está em `supabase/migrations/`.
- `SUPABASE_SECRET_KEY` (chave `sb_secret_...` em Project Settings → API Keys) é necessária para o admin criar usuários e redefinir senhas. Configure-a só no servidor (`.env.local` e Vercel), nunca com `NEXT_PUBLIC_`.
- Recomendado: em Authentication → Sign In / Providers, desligar **Allow new users to sign up** depois de criar o administrador. Mesmo ligado, quem se cadastra sozinho fica inativo e não vê dados (RLS).

## Deploy na Vercel

1. Suba o repositório no GitHub e importe-o em https://vercel.com/new (o framework Next.js é detectado sozinho), **ou**
2. Pela CLI: `npm i -g vercel@latest`, depois `vercel` (prévia) e `vercel --prod` (produção).

Variáveis opcionais (Settings → Environment Variables) com os dados que aparecem no boleto:

| Variável | Exemplo |
| --- | --- |
| `NEXT_PUBLIC_EMPRESA_NOME` | Nossa Ótica |
| `NEXT_PUBLIC_EMPRESA_CNPJ` | 00.000.000/0001-00 |
| `NEXT_PUBLIC_EMPRESA_ENDERECO` | Rua Exemplo, 123 - Centro |
| `NEXT_PUBLIC_BOLETO_BANCO` / `_BANCO_NOME` | 341 / Banco Itaú S.A. |
| `NEXT_PUBLIC_BOLETO_AGENCIA` / `_CONTA` / `_CARTEIRA` | 1234 / 12345 / 109 |

## Limitações atuais (próximos passos)

- **Boleto sem registro bancário**: a linha digitável e o código de barras são válidos no formato, mas o boleto só é pago na rede bancária depois de registrado no banco ou num emissor (Asaas, Mercado Pago, Efí, banco do cedente…). A integração entra em `gerarBoletos` e `baixarBoleto` (webhook de pagamento).

## Estrutura

```
src/lib/boleto.ts      cálculo FEBRABAN (módulo 10/11, fator, linha digitável, ITF)
src/lib/store.ts       dados e ações (pedidos, pagamentos, boletos)
src/app/pedidos        lista, novo pedido e detalhe
src/app/retirada       entrega dos óculos
src/app/pagamentos     recebimentos
src/app/boletos        lista, boleto individual e carnê
```
