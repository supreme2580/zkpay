import type { Metadata } from "next";
import { Inter } from "next/font/google";
import "./globals.css";
import { StarknetProvider } from "@/components/StarknetProvider";
import Link from "next/link";
import { ShieldCheck } from "lucide-react";
import { ConnectWallet } from "@/components/ConnectWallet";

const inter = Inter({ subsets: ["latin"] });

export const metadata: Metadata = {
  title: "ZKPay | Privacy-Preserving Bitcoin Payments",
  description: "Non-custodial, private Bitcoin gateway on Starknet using ZK-Proofs.",
};

export default function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  return (
    <html lang="en" className="dark">
      <body className={`${inter.className} bg-[#020617] text-slate-200 min-h-screen selection:bg-indigo-500/30`}>
        <StarknetProvider>
          <nav className="border-b border-slate-800/60 bg-[#020617]/80 backdrop-blur-xl sticky top-0 z-50">
            <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
              <div className="flex justify-between h-16 items-center">
                <div className="flex items-center gap-2.5">
                  <div className="p-1.5 rounded-lg bg-indigo-500/10 border border-indigo-500/20">
                    <ShieldCheck className="w-6 h-6 text-indigo-500" />
                  </div>
                  <Link href="/" className="text-lg font-bold tracking-tight text-white hover:text-indigo-400 transition-all">
                    ZKPay
                  </Link>
                </div>
                
                <div className="flex items-center gap-6">
                  <Link href="/dashboard" className="text-sm font-semibold text-slate-400 hover:text-white transition-colors">
                    Dashboard
                  </Link>
                  <div className="h-4 w-px bg-slate-800" />
                  <ConnectWallet />
                </div>
              </div>
            </div>
          </nav>
          
          <main className="min-h-[calc(100vh-64px)]">
            {children}
          </main>
          
          <footer className="border-t border-slate-800/60 py-12 bg-[#020617]">
            <div className="max-w-7xl mx-auto px-4 text-center">
              <p className="text-slate-500 text-sm font-medium">
                Built with Privacy on Starknet. © 2026 ZKPay.
              </p>
            </div>
          </footer>
        </StarknetProvider>
      </body>
    </html>
  );
}
