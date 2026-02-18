"use client";

import { useSearchParams, useParams } from "next/navigation";
import { useEffect, useState, Suspense } from "react";
import { useAccount, useSendTransaction } from "@starknet-react/core";
import { WBTC_ADDRESS, POOL_ADDRESS } from "@/constants/contracts";
import { ConnectWallet } from "@/components/ConnectWallet";
import { QRCodeSVG } from "qrcode.react";
import { Shield, ArrowRight, Loader2, CheckCircle2, Lock, CreditCard, ChevronRight, ShieldCheck, Globe, Copy, QrCode } from "lucide-react";
import { safeHex } from "@/lib/proof";

function PaymentContent() {
  const { commitment } = useParams();
  const searchParams = useSearchParams();
  const { isConnected } = useAccount();
  
  const amount = searchParams.get("amount") || "0";
  const invoiceId = (searchParams.get("ref") || searchParams.get("invoice") || searchParams.get("merchant") || "—").trim();

  const [txHash, setTxHash] = useState("");
  const [loading, setLoading] = useState(false);
  const [copied, setCopied] = useState(false);
  const [showQr, setShowQr] = useState(false);

  const { sendAsync: payInvoice } = useSendTransaction({ calls: [] });

  const handlePayment = async () => {
    const commitmentStr = Array.isArray(commitment) ? commitment[0] : commitment;
    if (!commitmentStr || !amount) return;
    setLoading(true);
    try {
      const amtBI = BigInt(Math.floor(parseFloat(amount) * 10 ** 8));
      const mask = (1n << 128n) - 1n;
      
      const res = await payInvoice([
        {
          contractAddress: WBTC_ADDRESS,
          entrypoint: "approve",
          calldata: [POOL_ADDRESS, safeHex(amtBI & mask), safeHex(amtBI >> 128n)],
        },
        {
          contractAddress: POOL_ADDRESS,
          entrypoint: "deposit",
          calldata: [
            safeHex(BigInt(commitmentStr) & mask), 
            safeHex(BigInt(commitmentStr) >> 128n), 
            safeHex(amtBI & mask), 
            safeHex(amtBI >> 128n)
          ],
        }
      ]);
      setTxHash(res.transaction_hash);
    } catch (e) {
      console.error(e);
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="min-h-screen bg-[#020617] flex items-center justify-center p-4">
      <div className="max-w-[1000px] w-full grid grid-cols-1 md:grid-cols-2 bg-slate-900 rounded-[2.5rem] overflow-hidden border border-slate-800 shadow-2xl animate-in fade-in duration-700">
        
        <div className="p-10 md:p-16 border-r border-slate-800/60 flex flex-col justify-between">
          <div className="space-y-8">
            <div className="flex items-center gap-3">
              <div className="p-2 rounded-xl bg-indigo-500/10 border border-indigo-500/20"><ShieldCheck className="w-6 h-6 text-indigo-500" /></div>
              <span className="font-black text-xl text-white uppercase italic">ZKPay</span>
            </div>
            <div>
              <span className="text-[10px] font-black text-slate-500 uppercase tracking-widest block mb-1">Invoice ID</span>
              <h1 className="text-3xl font-black text-white">{invoiceId}</h1>
            </div>
            <div className="space-y-2">
              <div className="flex items-baseline gap-2">
                <span className="text-6xl font-black text-white">{amount}</span>
                <span className="text-xl font-bold text-slate-500 uppercase">wBTC</span>
              </div>
              <div className="flex items-center gap-2 text-emerald-400 font-bold text-sm"><Shield className="w-3.5 h-3.5" /> Metadata Shield Active</div>
            </div>
          </div>
          <div className="pt-10 border-t border-slate-800/60 space-y-4">
            <div className="flex justify-between text-sm"><span className="text-slate-500">Network</span><span className="text-white font-bold flex items-center gap-1.5"><Globe className="w-3.5 h-3.5 text-indigo-500" /> Starknet Sepolia</span></div>
            <div className="flex justify-between text-sm"><span className="text-slate-500">Privacy</span><span className="text-white font-bold italic">Groth16 ZK-Proof Secured</span></div>
          </div>
        </div>

        <div className="p-10 md:p-16 bg-slate-900/50 flex flex-col justify-center">
          {txHash ? (
            <div className="text-center space-y-6">
              <div className="w-20 h-20 bg-emerald-500/10 rounded-full flex items-center justify-center mx-auto border border-emerald-500/20"><CheckCircle2 className="w-10 h-10 text-emerald-500" /></div>
              <h2 className="text-2xl font-black text-white uppercase italic">Payment Sent</h2>
              <a href={`https://sepolia.voyager.online/tx/${txHash}`} target="_blank" rel="noreferrer" className="inline-flex items-center gap-3 bg-white text-black font-black px-8 py-4 rounded-2xl uppercase text-sm tracking-widest">View Explorer <ArrowRight className="w-4 h-4" /></a>
            </div>
          ) : (
            <div className="space-y-8">
              <div className="space-y-4">
                <div className="flex items-center justify-between"><span className="text-[10px] font-black text-slate-500 uppercase tracking-widest">Shielded Pool</span>
                  <div className="flex gap-2">
                    <button onClick={() => setShowQr(!showQr)} className="p-1.5 hover:bg-slate-800 rounded-lg text-slate-500 cursor-pointer"><QrCode className="w-4 h-4" /></button>
                    <button onClick={() => { navigator.clipboard.writeText(POOL_ADDRESS); setCopied(true); setTimeout(() => setCopied(false), 2000); }} className="p-1.5 hover:bg-slate-800 rounded-lg text-slate-500 hover:text-emerald-400 cursor-pointer">{copied ? <CheckCircle2 className="w-4 h-4" /> : <Copy className="w-4 h-4" />}</button>
                  </div>
                </div>
                <div className="p-5 rounded-2xl bg-[#020617] border border-slate-800">
                  {showQr ? (
                    <div className="bg-white p-3 rounded-xl w-fit mx-auto mb-4"><QRCodeSVG value={POOL_ADDRESS} size={140} /></div>
                  ) : null}
                  <p className="text-[11px] font-mono text-slate-400 break-all leading-relaxed font-bold">
                    {POOL_ADDRESS}
                  </p>
                </div>
              </div>

              {!isConnected ? (
                <div className="text-center p-6 border border-dashed border-slate-800 rounded-3xl">
                  <ConnectWallet />
                </div>
              ) : (
                <button onClick={handlePayment} disabled={loading} className="w-full bg-indigo-600 hover:bg-indigo-500 disabled:opacity-50 text-white font-black py-5 rounded-2xl text-lg flex items-center justify-center gap-3 uppercase italic tracking-widest shadow-xl cursor-pointer">
                  {loading ? <Loader2 className="w-6 h-6 animate-spin" /> : <>Pay {amount} wBTC <ChevronRight className="w-5 h-5" /></>}
                </button>
              )}
              
              <div className="text-center text-[10px] font-black text-slate-600 uppercase tracking-widest flex items-center justify-center gap-2">
                <Lock className="w-3 h-3" /> Zero-Knowledge Verified
              </div>
            </div>
          )}
        </div>
      </div>
    </div>
  );
}

export default function PayInvoicePage() {
  return (
    <Suspense fallback={<div className="min-h-screen bg-[#020617] flex items-center justify-center"><Loader2 className="w-10 h-10 text-indigo-500 animate-spin" /></div>}>
      <PaymentContent />
    </Suspense>
  );
}
