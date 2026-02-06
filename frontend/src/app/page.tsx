import Link from "next/link";
import { 
  Shield, 
  Bitcoin, 
  Lock, 
  Zap, 
  ArrowRight, 
  Github, 
  Twitter, 
  ShieldCheck,
  Globe,
  Layers,
  Fingerprint
} from "lucide-react";

export default function Home() {
  return (
    <div className="space-y-32 pb-32">
      {/* Hero Section */}
      <section className="relative overflow-hidden pt-32 pb-24 sm:pt-48 sm:pb-32">
        <div className="absolute top-0 left-1/2 -translate-x-1/2 w-[1200px] h-[700px] bg-indigo-600/10 blur-[150px] rounded-full -z-10 opacity-60 animate-pulse" />
        
        <div className="text-center space-y-10 animate-in fade-in slide-in-from-bottom-12 duration-1000">
          <div className="inline-flex items-center gap-2.5 px-5 py-2.5 rounded-full bg-indigo-500/5 border border-indigo-500/10 text-indigo-400 text-[11px] font-black uppercase tracking-[0.25em] shadow-2xl shadow-indigo-500/5">
            <Shield className="w-3.5 h-3.5" />
            Zero-Knowledge Bitcoin Protocol
          </div>
          
          <h1 className="text-7xl md:text-9xl font-black tracking-tighter leading-[0.9] text-white italic uppercase">
            Privacy <br />
            <span className="text-transparent bg-clip-text bg-gradient-to-r from-indigo-500 via-indigo-400 to-indigo-600">is Native.</span>
          </h1>
          
          <p className="max-w-2xl mx-auto text-xl text-slate-400 leading-relaxed font-medium">
            The first metadata-shielded payment gateway for Bitcoin on Starknet. <br className="hidden md:block" />
            Non-custodial. Programmable. Private.
          </p>
          
          <div className="flex flex-col sm:flex-row items-center justify-center gap-6 pt-6">
            <Link 
              href="/dashboard" 
              className="group px-10 py-5 rounded-2xl bg-indigo-600 hover:bg-indigo-500 text-white font-black text-lg shadow-[0_20px_50px_-15px_rgba(79,70,229,0.4)] transition-all flex items-center gap-3 active:scale-95 uppercase italic tracking-widest cursor-pointer"
            >
              Enter Dashboard
              <ArrowRight className="w-5 h-5 group-hover:translate-x-1 transition-transform" />
            </Link>
            <button className="px-10 py-5 rounded-2xl bg-slate-900/50 hover:bg-slate-800 text-slate-300 font-black text-lg border border-slate-800 transition-all active:scale-95 uppercase italic tracking-widest backdrop-blur-sm cursor-pointer">
              Read Protocol
            </button>
          </div>
        </div>
      </section>

      {/* Stats / Trust */}
      <section className="max-w-5xl mx-auto grid grid-cols-2 md:grid-cols-4 gap-8 px-4">
        {[
          { label: "Architecture", value: "Groth16" },
          { label: "Privacy", value: "Metadata-Shielded" },
          { label: "Security", value: "Non-Custodial" },
          { label: "Speed", value: "Native Starknet" }
        ].map((stat, i) => (
          <div key={i} className="text-center space-y-1">
            <div className="text-[10px] font-black text-slate-600 uppercase tracking-widest">{stat.label}</div>
            <div className="text-lg font-black text-white italic uppercase tracking-tight">{stat.value}</div>
          </div>
        ))}
      </section>

      {/* Features Grid */}
      <section className="max-w-7xl mx-auto px-4 grid grid-cols-1 md:grid-cols-3 gap-8">
        <div className="bg-slate-900/40 border border-slate-800/60 rounded-[3rem] p-12 space-y-8 group hover:border-indigo-500/30 transition-all duration-500 backdrop-blur-sm">
          <div className="w-16 h-16 rounded-[1.5rem] bg-orange-500/5 flex items-center justify-center border border-orange-500/10 group-hover:scale-110 transition-transform shadow-2xl shadow-orange-500/10">
            <Bitcoin className="w-8 h-8 text-orange-500" />
          </div>
          <div className="space-y-4">
            <h3 className="text-2xl font-black text-white italic uppercase tracking-tight">Bitcoin Native</h3>
            <p className="text-slate-400 leading-relaxed font-medium">
              Tap into global Bitcoin liquidity using wBTC. Settlement happens on Starknet with full L1 security.
            </p>
          </div>
        </div>

        <div className="bg-slate-900/40 border border-slate-800/60 rounded-[3rem] p-12 space-y-8 group hover:border-indigo-500/30 transition-all duration-500 backdrop-blur-sm shadow-[0_20px_50px_-20px_rgba(0,0,0,0.5)]">
          <div className="w-16 h-16 rounded-[1.5rem] bg-indigo-500/5 flex items-center justify-center border border-indigo-500/10 group-hover:scale-110 transition-transform shadow-2xl shadow-indigo-500/10">
            <Fingerprint className="w-8 h-8 text-indigo-500" />
          </div>
          <div className="space-y-4">
            <h3 className="text-2xl font-black text-white italic uppercase tracking-tight">Zero Linkage</h3>
            <p className="text-slate-400 leading-relaxed font-medium">
              No on-chain connection between the payer's wallet and the merchant. Privacy by default, not by choice.
            </p>
          </div>
        </div>

        <div className="bg-slate-900/40 border border-slate-800/60 rounded-[3rem] p-12 space-y-8 group hover:border-indigo-500/30 transition-all duration-500 backdrop-blur-sm">
          <div className="w-16 h-16 rounded-[1.5rem] bg-indigo-500/5 flex items-center justify-center border border-indigo-500/10 group-hover:scale-110 transition-transform shadow-2xl shadow-indigo-500/10">
            <Layers className="w-8 h-8 text-indigo-400" />
          </div>
          <div className="space-y-4">
            <h3 className="text-2xl font-black text-white italic uppercase tracking-tight">Programmable</h3>
            <p className="text-slate-400 leading-relaxed font-medium">
              Trigger smart contract actions automatically upon payment verification. Atomic and secure.
            </p>
          </div>
        </div>
      </section>

      {/* The Privacy Shield - Redesigned */}
      <section className="max-w-7xl mx-auto px-4">
        <div className="bg-[#0f172a]/50 border border-slate-800/60 rounded-[4rem] p-12 md:p-24 relative overflow-hidden backdrop-blur-xl shadow-2xl">
          <div className="absolute top-0 right-0 w-[500px] h-[500px] bg-indigo-600/5 blur-[120px] -z-10 animate-pulse" />
          
          <div className="grid grid-cols-1 lg:grid-cols-2 gap-24 items-center">
            <div className="space-y-16">
              <div className="space-y-4">
                <h2 className="text-5xl font-black tracking-tighter text-white italic uppercase leading-none">The <br />Privacy <br />Shield</h2>
                <div className="h-1 w-20 bg-indigo-500 rounded-full" />
              </div>
              
              <div className="space-y-10">
                {[
                  { title: "Commit", desc: "Merchant generates a blind commitment locally using a secret salt." },
                  { title: "Deposit", desc: "Customer deposits funds into the Shielded Pool using the commitment link." },
                  { title: "Prove", desc: "Merchant generates a Groth16 ZK-proof of knowledge of the secret salt." },
                  { title: "Release", desc: "Contract verifies the proof, marks the nullifier, and releases funds." }
                ].map((step, i) => (
                  <div key={i} className="flex gap-8 group">
                    <div className="shrink-0 w-12 h-12 rounded-2xl bg-slate-900 border border-slate-800 flex items-center justify-center font-black text-indigo-500 shadow-2xl group-hover:border-indigo-500/50 transition-all italic">
                      {i + 1}
                    </div>
                    <div className="space-y-1.5">
                      <h4 className="font-black text-xl text-white italic uppercase tracking-tight">{step.title}</h4>
                      <p className="text-slate-500 text-sm leading-relaxed font-medium max-w-sm">{step.desc}</p>
                    </div>
                  </div>
                ))}
              </div>
            </div>
            
            <div className="relative group">
              <div className="absolute inset-0 bg-indigo-500/10 rounded-[3rem] blur-[60px] opacity-50 group-hover:opacity-100 transition-opacity duration-1000" />
              <div className="bg-[#020617] border border-slate-800 rounded-[3rem] p-10 shadow-2xl relative overflow-hidden">
                <div className="flex items-center justify-between mb-10">
                  <div className="flex gap-2.5">
                    <div className="w-3 h-3 rounded-full bg-red-500/20 border border-red-500/30" />
                    <div className="w-3 h-3 rounded-full bg-amber-500/20 border border-amber-500/30" />
                    <div className="w-3 h-3 rounded-full bg-emerald-500/20 border border-emerald-500/30" />
                  </div>
                  <div className="text-[10px] font-black text-slate-600 uppercase tracking-[0.2em]">Verification Circuit</div>
                </div>
                
                <div className="space-y-6 font-mono text-sm leading-relaxed">
                  <p className="text-slate-500 italic"># Shielded Pool Integrity</p>
                  <pre className="text-indigo-400/90 bg-indigo-500/5 p-6 rounded-2xl border border-indigo-500/10">
                    <code>{`Poseidon(
  secret_salt,
  amount
) == commitment

Poseidon(
  secret_salt,
  commitment
) == nullifier`}</code>
                  </pre>
                  <div className="flex items-center gap-3 px-2">
                    <div className="w-2 h-2 rounded-full bg-emerald-500 animate-pulse" />
                    <span className="text-[10px] font-bold text-emerald-500/80 uppercase tracking-widest tracking-widest">Soundness Verified</span>
                  </div>
                </div>
              </div>
            </div>
          </div>
        </div>
      </section>

      {/* Final CTA */}
      <section className="text-center py-20 space-y-12 max-w-4xl mx-auto px-4">
        <h2 className="text-5xl md:text-7xl font-black italic uppercase tracking-tighter text-white">Ready to scale <br />with privacy?</h2>
        <div className="flex flex-col sm:flex-row items-center justify-center gap-6">
          <Link href="/dashboard" className="w-full sm:w-auto px-12 py-5 rounded-2xl bg-white text-black font-black text-lg hover:bg-slate-200 transition-all uppercase italic tracking-widest cursor-pointer">
            Launch Dashboard
          </Link>
          <div className="flex gap-8 text-slate-600 pt-4 sm:pt-0">
            <a href="#" className="hover:text-indigo-400 transition-colors cursor-pointer"><Twitter className="w-8 h-8" /></a>
            <a href="#" className="hover:text-white transition-colors cursor-pointer"><Github className="w-8 h-8" /></a>
          </div>
        </div>
      </section>
    </div>
  );
}
