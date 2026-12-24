import type { Metadata } from "next";
import { Geist, Geist_Mono } from "next/font/google";
import { Suspense } from "react";
import { Navegacao } from "@/components/Navegacao";
import { SomenteNavegador } from "@/components/SomenteNavegador";
import { Carregando } from "@/components/ui";
import { empresa } from "@/lib/config";
import { Protegido, ProvedorSessao } from "@/lib/sessao";
import "./globals.css";

const geistSans = Geist({
  variable: "--font-geist-sans",
  subsets: ["latin"],
});

const geistMono = Geist_Mono({
  variable: "--font-geist-mono",
  subsets: ["latin"],
});

export const metadata: Metadata = {
  title: `${empresa.nome} — Gestão`,
  description: "Pedidos de óculos, retirada, pagamentos e boletos",
};

export default function RootLayout({ children }: LayoutProps<"/">) {
  return (
    <html
      lang="pt-BR"
      className={`${geistSans.variable} ${geistMono.variable} h-full antialiased`}
    >
      <body className="flex min-h-full flex-col bg-zinc-50 text-zinc-900">
        <Suspense fallback={<Carregando />}>
          <SomenteNavegador>
            <ProvedorSessao>
              <Navegacao />
              <main className="mx-auto w-full max-w-6xl flex-1 px-4 py-6 sm:py-8 print:max-w-none print:p-0">
                <Protegido>{children}</Protegido>
              </main>
            </ProvedorSessao>
          </SomenteNavegador>
        </Suspense>
      </body>
    </html>
  );
}
