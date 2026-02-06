"use client";

import { useState, useEffect, useCallback } from "react";
import { useAccount, useSendTransaction, useProvider } from "@starknet-react/core";
import { WBTC_ADDRESS, VERIFIER_ADDRESS, POOL_ADDRESS } from "@/constants/contracts";
import { 
  deriveMasterSeed, 
  generateShieldedWithdrawProof, 
  formatGroth16ProofForStarknet,
  poseidonBN254,
  safeHex,
  ZKProofResult
} from "@/lib/proof";
import { hash, num } from "starknet";
import { getQuotes } from "@avnu/avnu-sdk";
import { 
  Shield, 
  List, 
  Plus, 
  Zap, 
  Key, 
  Trash2, 
  Share2, 
  Fingerprint, 
  RefreshCw, 
  ArrowLeftRight, 
  DollarSign, 
  Bitcoin,
  Loader2,
  ChevronDown,
  ChevronUp,
  Copy,
  Check
} from "lucide-react";
import { clsx, type ClassValue } from "clsx";
import { twMerge } from "tailwind-merge";

function cn(...inputs: ClassValue[]) { return twMerge(clsx(inputs)); }

function middleTruncate(str: string, start: number = 6, end: number = 4) {
  if (!str || str.length <= (start + end)) return str;
  return `${str.substring(0, start)}...${str.substring(str.length - end)}`;
}

const USDC_ADDRESS = "0x053c9125369e359670733e4F841101a13339331eb7B73E3e0799E104E608f844";

interface Invoice {
  id: string; 
  amount: string;
  commitmentLow: string;
  commitmentHigh: string;
  tx: string;
  timestamp: string;
  contractAddress: string;
  callback?: { target: string; selector: string; args: string[]; };
}

const generateRandomId = () => "INV-" + Math.random().toString(36).substring(2, 8).toUpperCase();

export default function MerchantDashboard() {
  const { address, account, isConnected } = useAccount();
  const [internalRef, setInternalRef] = useState("");
  const [amount, setAmount] = useState("");
  const [amountMode, setAmountMode] = useState<'wBTC' | 'USDC'>('wBTC');
  const [usdEquivalent, setUsdEquivalent] = useState<string | null>(null);
  const [wbtcEquivalent, setWbtcEquivalent] = useState<string | null>(null);
  const [isFetchingQuote, setIsFetchingQuote] = useState(false);
  const [showCallbacks, setShowCallbacks] = useState(false);
  const [callbackTarget, setCallbackTarget] = useState("");
  const [callbackSelector, setCallbackSelector] = useState("");
  const [callbackArgs, setCallbackArgs] = useState("");
  const [loading, setLoading] = useState(false);
  const [claimingId, setClaimingId] = useState<string | null>(null);
  const [copiedId, setCopiedId] = useState<string | null>(null);
  const [createdInvoices, setCreatedInvoices] = useState<Invoice[]>([]);
  const [status, setStatus] = useState<{ type: 'success' | 'error' | 'idle', message: string }>({ type: 'idle', message: '' });

  const { sendAsync: deployInvoice } = useSendTransaction({ calls: [] });
  const { sendAsync: claimPayment } = useSendTransaction({ calls: [] });

  useEffect(() => { setInternalRef(generateRandomId()); }, []);

  useEffect(() => {
    const saved = localStorage.getItem("zkpay_invoices");
    if (saved) {
      try {
        const parsed: unknown = JSON.parse(saved);
        if (!Array.isArray(parsed)) return;
        setCreatedInvoices(parsed.map((inv: any) => ({
          ...inv,
          commitmentLow: safeHex(inv.commitmentLow || inv.commitment),
          commitmentHigh: safeHex(inv.commitmentHigh)
        })));
      } catch (e) {}
    }
  }, []);

  const saveInvoices = (invoices: Invoice[]) => {
    setCreatedInvoices(invoices);
    localStorage.setItem("zkpay_invoices", JSON.stringify(invoices));
  };

  const fetchQuote = useCallback(async (val: string, mode: 'wBTC' | 'USDC') => {
    if (!val || isNaN(parseFloat(val)) || parseFloat(val) <= 0) {
      setUsdEquivalent(null); setWbtcEquivalent(null); return;
    }
    setIsFetchingQuote(true);
    try {
      const sellAmount = BigInt(Math.floor(parseFloat(val) * (mode === 'wBTC' ? 10**8 : 10**6)));
      const quotes = await getQuotes({ sellTokenAddress: mode === 'wBTC' ? WBTC_ADDRESS : USDC_ADDRESS, buyTokenAddress: mode === 'wBTC' ? USDC_ADDRESS : WBTC_ADDRESS, sellAmount });
      if (quotes.length > 0) {
        const outVal = (Number(quotes[0].buyAmount) / (mode === 'wBTC' ? 10**6 : 10**8)).toFixed(mode === 'wBTC' ? 2 : 8);
        if (mode === 'wBTC') setUsdEquivalent(outVal); else setWbtcEquivalent(outVal);
      }
    } catch {} finally { setIsFetchingQuote(false); }
  }, []);

  useEffect(() => {
    const timer = setTimeout(() => fetchQuote(amount, amountMode), 500);
    return () => clearTimeout(timer);
  }, [amount, amountMode, fetchQuote]);

  const createInvoice = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!amount || !address) return;
    setLoading(true);
    try {
      const masterSeed = deriveMasterSeed(address);
      const invoiceSecret = hash.computePedersenHash(BigInt(safeHex(masterSeed)), BigInt(safeHex(hash.starknetKeccak(internalRef))));
      
      const amountBI = BigInt(Math.floor(parseFloat(amount) * 10 ** 8));
      
      // Callback Metadata
      const cbTarget = callbackTarget || "0x0";
      const cbSelector = callbackSelector || "0x0";
      const cbArgsArr = callbackArgs ? callbackArgs.split(',').map(a => a.trim()) : [];
      const cbArgsHash = hash.computePoseidonHashOnElements(cbArgsArr.map(a => BigInt(safeHex(a))));

      // Commitment = Poseidon(secret, amount, target, selector, argsHash)
      const commitment = await poseidonBN254([
        BigInt(safeHex(invoiceSecret)), 
        amountBI,
        BigInt(safeHex(cbTarget)),
        BigInt(safeHex(cbSelector)),
        BigInt(cbArgsHash)
      ]);
      
      const newInv: Invoice = {
        id: internalRef,
        amount,
        commitmentLow: safeHex(BigInt(commitment) & ((1n << 128n) - 1n)),
        commitmentHigh: safeHex(BigInt(commitment) >> 128n),
        tx: "Ready",
        timestamp: new Date().toLocaleString(),
        contractAddress: POOL_ADDRESS,
        callback: callbackTarget ? { target: cbTarget, selector: cbSelector, args: cbArgsArr } : undefined
      };

      saveInvoices([newInv, ...createdInvoices]);
      setStatus({ type: 'success', message: 'Shielded invoice created.' });
      setAmount(""); setInternalRef(generateRandomId());
    } catch (error: any) { 
      setStatus({ type: 'error', message: error.message || 'Failed' }); 
    } finally { 
      setLoading(false); 
    }
  };

  const handleClaim = async (inv: Invoice) => {
    if (!address) return;
    setClaimingId(inv.id);
    try {
      const masterSeed = deriveMasterSeed(address);
      const invoiceSecret = hash.computePedersenHash(BigInt(safeHex(masterSeed)), BigInt(safeHex(hash.starknetKeccak(inv.id))));
      
      const amountBI = BigInt(Math.floor(parseFloat(inv.amount) * 10 ** 8));
      
      // Callback Metadata
      const cbTarget = inv.callback?.target || "0x0";
      const cbSelector = inv.callback?.selector || "0x0";
      const cbArgsArr = inv.callback?.args || [];
      const cbArgsHash = hash.computePoseidonHashOnElements(cbArgsArr.map(a => BigInt(safeHex(a))));

      const commitment = await poseidonBN254([
        BigInt(safeHex(invoiceSecret)), 
        amountBI,
        BigInt(safeHex(cbTarget)),
        BigInt(safeHex(cbSelector)),
        BigInt(cbArgsHash)
      ]);
      const nullifier = await poseidonBN254([BigInt(safeHex(invoiceSecret)), BigInt(commitment)]);

      const { proof, publicInputs } = await generateShieldedWithdrawProof(
        safeHex(invoiceSecret),
        amountBI,
        address!,
        commitment,
        nullifier,
        cbTarget,
        cbSelector,
        cbArgsHash
      );

      const calldata = await formatGroth16ProofForStarknet(proof, publicInputs);

      const mask = (1n << 128n) - 1n;

      await claimPayment([{
        contractAddress: POOL_ADDRESS,
        entrypoint: "withdraw",
        calldata: [
          ...calldata,
          safeHex(BigInt(nullifier) & mask),
          safeHex(BigInt(nullifier) >> 128n),
          safeHex(address),
          safeHex(amountBI & mask),
          safeHex(amountBI >> 128n),
          safeHex(BigInt(commitment) & mask),
          safeHex(BigInt(commitment) >> 128n),
          safeHex(cbTarget),
          safeHex(cbSelector),
          cbArgsArr.length,
          ...cbArgsArr.map(a => safeHex(a))
        ]
      }]);

      setStatus({ type: 'success', message: 'Payment claimed and callback triggered!' });
    } catch (e: any) {
      console.error(e);
      setStatus({ type: 'error', message: e.message || 'Claim failed' });
    } finally {
      setClaimingId(null);
    }
  };

  const deleteInvoice = (id: string) => saveInvoices(createdInvoices.filter(i => i.id !== id));

  return (
    <div className="max-w-7xl mx-auto px-4 py-12 space-y-12 animate-in fade-in duration-700">
      <header className="flex flex-col md:flex-row md:items-end justify-between gap-6 border-b border-slate-800/60 pb-10">
        <div className="space-y-2">
          <h1 className="text-4xl font-extrabold tracking-tight text-white italic uppercase tracking-tighter">Dashboard</h1>
          <p className="text-slate-400 text-lg font-medium">Stateless privacy for Starknet commerce.</p>
        </div>
      </header>

      {!isConnected ? (
        <div className="bg-slate-900/40 border border-slate-800/60 rounded-[2.5rem] p-16 text-center space-y-8 backdrop-blur-sm">
          <div className="w-20 h-20 bg-indigo-500/10 rounded-3xl flex items-center justify-center mx-auto border border-indigo-500/20">
            <Shield className="w-10 h-10 text-indigo-500" />
          </div>
          <div className="space-y-2 text-center flex flex-col items-center">
            <h2 className="text-2xl font-bold text-white uppercase italic tracking-widest">Access Restricted</h2>
            <p className="text-slate-400 max-w-sm mx-auto font-medium">Connect your wallet to manage your shielded gateway.</p>
          </div>
        </div>
      ) : (
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-10">
          <div className="lg:col-span-4">
            <div className="bg-slate-900 border border-slate-800/60 rounded-[2rem] p-8 sticky top-24 shadow-2xl">
              <div className="flex items-center gap-3 mb-8">
                <div className="p-2.5 rounded-xl bg-indigo-500/10 border border-indigo-500/20">
                  <Fingerprint className="w-5 h-5 text-indigo-500" />
                </div>
                <h2 className="text-xl font-bold text-white uppercase italic tracking-widest">Create Invoice</h2>
              </div>

              <form onSubmit={createInvoice} className="space-y-6">
                <div className="space-y-2">
                  <div className="flex items-center justify-between px-1">
                    <label className="text-[11px] font-black text-slate-500 uppercase tracking-[0.2em]">Amount ({amountMode})</label>
                    <button type="button" onClick={() => {
                      if (amountMode === 'wBTC') { if (usdEquivalent) setAmount(usdEquivalent); setAmountMode('USDC'); } 
                      else { if (wbtcEquivalent) setAmount(wbtcEquivalent); setAmountMode('wBTC'); }
                    }} className="text-[10px] font-bold text-indigo-400 hover:text-indigo-300 flex items-center gap-1 transition-colors cursor-pointer">
                      <ArrowLeftRight className="w-3 h-3" /> Swap to {amountMode === 'wBTC' ? 'USDC' : 'wBTC'}
                    </button>
                  </div>
                  <div className="relative group">
                    <input type="number" step="any" value={amount} onChange={(e) => setAmount(e.target.value)} placeholder="0.00" className="w-full bg-[#020617] border border-slate-800 rounded-2xl pl-12 pr-16 py-4 focus:ring-2 focus:ring-indigo-500/50 outline-none transition-all placeholder:text-slate-700 font-mono font-bold text-white text-lg" required />
                    <div className="absolute left-4 top-1/2 -translate-y-1/2 text-slate-500">{amountMode === 'wBTC' ? <Bitcoin className="w-5 h-5" /> : <DollarSign className="w-5 h-5" />}</div>
                  </div>
                  {(usdEquivalent || wbtcEquivalent) && (
                    <div className="px-2 flex items-center gap-2 text-[10px] font-bold text-slate-500 italic uppercase tracking-wider">
                      <RefreshCw className={cn("w-3 h-3", isFetchingQuote && "animate-spin")} /> Approx. {amountMode === 'wBTC' ? `${usdEquivalent} USDC` : `${wbtcEquivalent} wBTC`}
                    </div>
                  )}
                </div>

                <div className="space-y-2">
                  <label className="text-[11px] font-black text-slate-500 uppercase tracking-[0.2em] px-1">Internal ID</label>
                  <div className="relative">
                    <input type="text" value={internalRef} onChange={(e) => setInternalRef(e.target.value)} className="w-full bg-[#020617] border border-slate-800 rounded-2xl pl-5 pr-12 py-4 focus:ring-2 focus:ring-indigo-500/50 outline-none transition-all placeholder:text-slate-700 font-medium text-white" required />
                    <button type="button" onClick={() => setInternalRef(generateRandomId())} className="absolute right-4 top-1/2 -translate-y-1/2 p-2 hover:bg-slate-800 rounded-xl text-slate-500 hover:text-slate-200 transition-all cursor-pointer" title="Regenerate ID"><RefreshCw className="w-4 h-4" /></button>
                  </div>
                </div>

                <div className="space-y-4 pt-2">
                  <button type="button" onClick={() => setShowCallbacks(!showCallbacks)} className="flex items-center justify-between w-full px-4 py-3 rounded-xl bg-slate-800/30 border border-slate-800 hover:bg-slate-800 transition-colors group cursor-pointer">
                    <span className="text-xs font-bold text-slate-400 group-hover:text-slate-200 transition-colors uppercase tracking-widest">Programmable Actions</span>
                    {showCallbacks ? <ChevronUp className="w-4 h-4 text-slate-500" /> : <ChevronDown className="w-4 h-4 text-slate-500" />}
                  </button>
                  {showCallbacks && (
                    <div className="space-y-4 p-4 rounded-2xl bg-[#020617] border border-slate-800 animate-in slide-in-from-top-2">
                      <div className="space-y-1.5">
                        <label className="text-[10px] font-black text-slate-500 uppercase px-1">Target Address</label>
                        <input type="text" value={callbackTarget} onChange={(e) => setCallbackTarget(e.target.value)} placeholder="0x0..." className="w-full bg-slate-900 border border-slate-800 rounded-xl px-4 py-2.5 text-xs font-mono outline-none focus:border-indigo-500/50 text-white" />
                      </div>
                      <div className="space-y-1.5">
                        <label className="text-[10px] font-black text-slate-500 uppercase px-1">Selector</label>
                        <input type="text" value={callbackSelector} onChange={(e) => setCallbackSelector(e.target.value)} placeholder="0x..." className="w-full bg-slate-900 border border-slate-800 rounded-xl px-4 py-2.5 text-xs font-mono outline-none focus:border-indigo-500/50 text-white" />
                      </div>
                      <div className="space-y-1.5">
                        <label className="text-[10px] font-black text-slate-500 uppercase px-1">Static Args (CSV)</label>
                        <input type="text" value={callbackArgs} onChange={(e) => setCallbackArgs(e.target.value)} placeholder="arg1, arg2..." className="w-full bg-slate-900 border border-slate-800 rounded-xl px-4 py-2.5 text-xs font-mono outline-none focus:border-indigo-500/50 text-white" />
                      </div>
                    </div>
                  )}
                </div>

                <button type="submit" disabled={loading} className="w-full bg-indigo-600 hover:bg-indigo-500 disabled:opacity-50 text-white font-bold py-4.5 rounded-2xl shadow-xl shadow-indigo-600/20 transition-all flex items-center justify-center gap-3 active:scale-95 group uppercase tracking-widest italic cursor-pointer">
                  {loading ? <Loader2 className="w-5 h-5 animate-spin" /> : <><Shield className="w-4 h-4 group-hover:rotate-12 transition-transform" /> Create invoice</>}
                </button>
                {status.message && (
                  <div className={cn("p-4 rounded-2xl text-[13px] font-semibold animate-in slide-in-from-top-2 border", status.type === 'success' ? "bg-emerald-500/5 text-emerald-400 border-emerald-500/20" : "bg-red-500/5 text-red-400 border-red-500/20")}>{status.message}</div>
                )}
              </form>
            </div>
          </div>

          <div className="lg:col-span-8 space-y-8">
            <div className="flex items-center justify-between px-4">
              <div className="flex items-center gap-3">
                <List className="w-5 h-5 text-slate-500" />
                <h2 className="text-xl font-bold text-slate-200 uppercase italic tracking-widest">Invoices</h2>
              </div>
              <span className="text-[10px] font-black text-slate-500 uppercase tracking-widest bg-slate-900 px-3 py-1 rounded-full border border-slate-800">{createdInvoices.length} Verified</span>
            </div>

            {createdInvoices.length === 0 ? (
              <div className="bg-slate-900/20 border border-dashed border-slate-800 rounded-[2.5rem] py-32 text-center space-y-4">
                <div className="w-16 h-16 bg-slate-800/50 rounded-full flex items-center justify-center mx-auto"><Zap className="w-8 h-8 text-slate-600" /></div>
                <p className="text-slate-500 font-medium italic">No active shields found. Your local gateway is empty.</p>
              </div>
            ) : (
              <div className="grid grid-cols-1 gap-6">
                {createdInvoices.map((inv) => (
                  <div key={inv.commitmentLow} className="group bg-slate-900 border border-slate-800/60 rounded-[2rem] p-8 hover:border-indigo-500/30 transition-all shadow-xl hover:shadow-indigo-500/5">
                    <div className="flex flex-col md:flex-row justify-between gap-8 text-left">
                      <div className="space-y-4 flex-1">
                        <div className="flex items-center gap-3">
                          <div className="flex items-center gap-2 group/id">
                            <span className="text-2xl font-black text-white italic uppercase tracking-tighter">{inv.id}</span>
                            <button 
                              onClick={() => {
                                navigator.clipboard.writeText(inv.id);
                                setCopiedId(inv.id);
                                setTimeout(() => setCopiedId(null), 2000);
                              }}
                              className="p-1.5 rounded-lg bg-slate-800/40 hover:bg-slate-800 text-slate-500 hover:text-indigo-400 transition-all opacity-0 group-hover/id:opacity-100 cursor-pointer"
                            >
                              {copiedId === inv.id ? <Check className="w-3.5 h-3.5" /> : <Copy className="w-3.5 h-3.5" />}
                            </button>
                          </div>
                          <span className="px-3 py-1 rounded-lg bg-slate-800/50 text-slate-400 text-[10px] font-bold uppercase tracking-wider">{inv.timestamp}</span>
                        </div>
                        <div className="flex items-end gap-2 text-indigo-400">
                          <span className="text-4xl font-black font-mono tracking-tighter">{inv.amount}</span>
                          <span className="text-xs font-bold text-slate-600 mb-1.5 uppercase tracking-tighter">wBTC</span>
                        </div>
                        <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                          <div className="p-4 rounded-2xl bg-[#020617] border border-slate-800 space-y-2">
                            <div className="flex justify-between items-center">
                              <span className="text-[10px] font-black text-slate-600 uppercase tracking-widest italic">Authorization</span>
                              <Key className="w-3 h-3 text-amber-500" />
                            </div>
                            <p className="text-[11px] font-mono text-slate-400 break-all truncate italic">Stateless ZK-Claim</p>
                          </div>
                          <div className="p-4 rounded-2xl bg-[#020617] border border-slate-800 space-y-2 text-left group/ref">
                            <div className="flex justify-between items-center">
                              <span className="text-[10px] font-black text-slate-600 uppercase tracking-widest italic">Invoice reference</span>
                              <div className="flex items-center gap-1.5">
                                <button 
                                  onClick={() => {
                                    const full = inv.commitmentLow;
                                    navigator.clipboard.writeText(full);
                                    setCopiedId(full);
                                    setTimeout(() => setCopiedId(null), 2000);
                                  }}
                                  className="p-1 rounded-md hover:bg-slate-800 text-slate-600 hover:text-indigo-400 transition-all opacity-0 group-hover/ref:opacity-100 cursor-pointer"
                                >
                                  {copiedId === inv.commitmentLow ? <Check className="w-2.5 h-2.5" /> : <Copy className="w-2.5 h-2.5" />}
                                </button>
                                <Shield className="w-3 h-3 text-indigo-500" />
                              </div>
                            </div>
                            <p className="text-[11px] font-mono text-slate-400 break-all truncate text-left italic">
                              {middleTruncate(inv.commitmentLow || "0x0", 10, 8)}
                            </p>
                          </div>
                        </div>
                      </div>
                      <div className="flex md:flex-col gap-3 justify-center md:min-w-[200px]">
                        <button onClick={() => handleClaim(inv)} disabled={claimingId === inv.commitmentLow} className="bg-indigo-600 hover:bg-indigo-500 disabled:opacity-50 text-white font-bold py-4 px-6 rounded-2xl transition-all flex items-center justify-center gap-2 group/btn shadow-lg shadow-indigo-600/10 uppercase italic text-sm tracking-widest cursor-pointer">
                          {claimingId === inv.commitmentLow ? <Loader2 className="w-4 h-4 animate-spin" /> : <>Claim Funds <Zap className="w-4 h-4 group-hover/btn:scale-110 transition-transform" /></>}
                        </button>
                        <div className="flex gap-2">
                          <button onClick={() => {
                            const commitmentFull = safeHex((BigInt(safeHex(inv.commitmentHigh)) << BigInt(128)) | BigInt(safeHex(inv.commitmentLow)));
                            const url = `${window.location.origin}/pay/${commitmentFull}?ref=${encodeURIComponent(inv.id)}&amount=${encodeURIComponent(inv.amount)}`;
                            navigator.clipboard.writeText(url); setStatus({ type: 'success', message: 'Link copied!' });
                          }} className="flex-1 bg-slate-800 hover:bg-slate-700 text-white font-bold py-3.5 px-4 rounded-2xl transition-all flex items-center justify-center gap-2 text-xs border border-slate-700 uppercase italic tracking-widest cursor-pointer"><Share2 className="w-4 h-4" /> Link</button>
                          <button onClick={() => deleteInvoice(inv.id)} className="p-3.5 bg-red-500/5 hover:bg-red-500/10 text-red-500/60 hover:text-red-500 rounded-2xl border border-red-500/10 transition-all cursor-pointer"><Trash2 className="w-4 h-4" /></button>
                        </div>
                      </div>
                    </div>
                  </div>
                ))}
              </div>
            )}
          </div>
        </div>
      )}
    </div>
  );
}
