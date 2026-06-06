import React, { useState } from "react";
import { Sparkles, Crown, Code, BookOpen, Heart, TrendingUp, Cpu, Languages, Check, ArrowRight, ShieldCheck } from "lucide-react";

interface LandingPageProps {
  onSignInWithGoogle: () => void;
  onEnterAsDemo: () => void;
}

export default function LandingPage({
  onSignInWithGoogle,
  onEnterAsDemo,
}: LandingPageProps) {
  const [sandboxPrompt, setSandboxPrompt] = useState("");
  const [sandboxAnswer, setSandboxAnswer] = useState("");
  const [loadingSandbox, setLoadingSandbox] = useState(false);

  const handleSandboxSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!sandboxPrompt.trim()) return;
    setLoadingSandbox(true);
    setSandboxAnswer("");

    // Simulate instant responsive intelligent streaming effect
    setTimeout(() => {
      setLoadingSandbox(false);
      setSandboxAnswer(
        `💡 **Sandbox Intelligence Output:** To access fully personalized real-time chats, persistent histories, PDF analyzer tools, and multi-turn custom system prompts, please **Sign In** below.\n\nHere's a quick summary:\n* Standard AI parameters: Active\n* Premium benefits: Up to 99% faster reasoning capability with **Professional Tier**.`
      );
    }, 1200);
  };

  const PROFEATURES = [
    {
      title: "Custom System Prompts",
      desc: "Tailor the system instructions directly or trigger specialized expert templates.",
      icon: <Cpu className="w-5 h-5 text-indigo-500" />
    },
    {
      title: "Multimodal Attachments",
      desc: "Upload text, code, audio, and images directly into conversation flows.",
      icon: <Sparkles className="w-5 h-5 text-amber-500" />
    },
    {
      title: "Translates & Localizes",
      desc: "Express fluent, professional translation across dozens of international languages.",
      icon: <Languages className="w-5 h-5 text-purple-500" />
    },
    {
      title: "Interactive Programming Advisor",
      desc: "Draft clean, type-safe structures and resolve bugs inside markdown grids.",
      icon: <Code className="w-5 h-5 text-teal-500" />
    }
  ];

  return (
    <div className="min-h-screen bg-slate-50 dark:bg-zinc-950 text-zinc-900 dark:text-zinc-100 transition-colors">
      
      {/* Navbar Header */}
      <header className="sticky top-0 z-40 bg-white/70 dark:bg-zinc-900/60 backdrop-blur-md border-b border-zinc-100 dark:border-zinc-800 px-6 py-4 flex items-center justify-between">
        <div className="flex items-center gap-2">
          <div className="flex h-9 w-9 items-center justify-center rounded-xl bg-indigo-600 text-white shadow-md shadow-indigo-500/20">
            <Sparkles className="w-5 h-5" />
          </div>
          <span className="font-bold font-sans text-md tracking-tight text-zinc-900 dark:text-zinc-100">Universe AI</span>
        </div>
        
        <div className="flex items-center gap-3">
          <button
            id="landing-demo-btn"
            onClick={onEnterAsDemo}
            className="text-xs font-semibold text-zinc-600 dark:text-zinc-400 hover:text-indigo-600 transition p-2"
          >
            Demo Explorer
          </button>
          <button
            id="landing-signin-btn"
            onClick={onSignInWithGoogle}
            className="rounded-xl bg-indigo-600 hover:bg-indigo-700 text-white shadow-md px-3.5 py-1.5 text-xs font-semibold flex items-center gap-1.5 transition"
          >
            Google Identity
          </button>
        </div>
      </header>

      {/* Main Hero Container */}
      <main className="max-w-6xl mx-auto px-6 py-12 md:py-20 space-y-24">
        
        <div className="grid grid-cols-1 md:grid-cols-12 gap-12 items-center">
          
          {/* Left Hero */}
          <div className="md:col-span-6 space-y-6">
            <div className="inline-flex items-center gap-1.5 rounded-full bg-indigo-500/10 dark:bg-indigo-500/20 px-3.5 py-1 text-xs font-bold text-indigo-600 dark:text-indigo-400">
              <Crown className="w-3.5 h-3.5 text-amber-500 animate-bounce" /> Gemini v3.5 Generative Architecture
            </div>

            <h1 className="text-4xl md:text-5xl font-extrabold font-sans tracking-tight text-zinc-950 dark:text-white leading-tight">
              An intelligent, responsive chatbot built for <span className="text-indigo-600">everyone</span>.
            </h1>

            <p className="text-sm md:text-base text-zinc-500 dark:text-zinc-400 leading-relaxed max-w-lg">
              Unlock professional software development, marketing copywriting, Socrates academic modules, and fluid language translation in one high-tempo platform.
            </p>

            <div className="pt-4 flex flex-wrap gap-4">
              <button
                id="hero-signin-btn"
                onClick={onSignInWithGoogle}
                className="rounded-xl bg-gradient-to-r from-indigo-600 to-violet-600 hover:from-indigo-700 hover:to-violet-700 text-white shadow-xl px-5 py-3 text-sm font-bold flex items-center gap-2 transition animate-pulse-hover"
              >
                Start Free with Google <ArrowRight className="w-4 h-4" />
              </button>
              <button
                id="hero-demo-btn"
                onClick={onEnterAsDemo}
                className="rounded-xl bg-white dark:bg-zinc-900 border border-zinc-200 dark:border-zinc-800 hover:bg-zinc-50 dark:hover:bg-zinc-800 text-zinc-800 dark:text-zinc-200 px-5 py-3 text-sm font-bold transition"
              >
                Access Offline Demo
              </button>
            </div>
          </div>

          {/* Right Hero Sandbox */}
          <div className="md:col-span-6">
            <div className="rounded-2xl border border-zinc-200 dark:border-zinc-800 bg-white dark:bg-zinc-900 p-6 shadow-2xl space-y-4">
              <div className="flex items-center justify-between border-b border-zinc-100 dark:border-zinc-800/80 pb-3">
                <span className="text-xs font-semibold text-zinc-400 dark:text-zinc-500 font-mono tracking-wider">LIVE MODEL PLAYGROUND</span>
                <span className="h-2 w-2 rounded-full bg-emerald-500 animate-ping" />
              </div>

              <form onSubmit={handleSandboxSubmit} className="space-y-3">
                <label className="block text-xs font-semibold text-zinc-500">Ask the Sandbox anything:</label>
                <div className="flex gap-2">
                  <input
                    id="sandbox-prompt-input"
                    type="text"
                    placeholder="e.g. Generate a marketing headline..."
                    value={sandboxPrompt}
                    onChange={(e) => setSandboxPrompt(e.target.value)}
                    className="flex-1 rounded-xl border border-zinc-200 dark:border-zinc-800 bg-zinc-50 dark:bg-zinc-950 px-3.5 py-2 text-sm outline-none focus:border-indigo-500 dark:text-zinc-100"
                  />
                  <button
                    id="submit-sandbox-btn"
                    type="submit"
                    disabled={loadingSandbox}
                    className="rounded-xl bg-zinc-900 dark:bg-zinc-100 dark:text-zinc-900 font-semibold text-white text-xs px-3.5 py-2 hover:opacity-90 disabled:opacity-50 transition duration-150"
                  >
                    {loadingSandbox ? "Streaming..." : "Generate"}
                  </button>
                </div>
              </form>

              {sandboxAnswer && (
                <div className="rounded-xl bg-indigo-500/5 border border-indigo-500/10 p-3.5 text-xs text-zinc-700 dark:text-zinc-300 leading-relaxed font-sans animate-fade-in whitespace-pre-line">
                  {sandboxAnswer}
                </div>
              )}
            </div>
          </div>

        </div>

        {/* Feature Grid */}
        <section className="space-y-12">
          <div className="text-center space-y-3 max-w-xl mx-auto">
            <h2 className="text-2xl md:text-3xl font-extrabold tracking-tight">Superpowered SaaS Pillars</h2>
            <p className="text-sm text-zinc-500 dark:text-zinc-400">Everything you expect from an elite, premium-grade generative AI assistant, organized carefully.</p>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-6">
            {PROFEATURES.map((col, idx) => (
              <div key={idx} className="rounded-2xl border border-zinc-200 dark:border-zinc-850 bg-white dark:bg-zinc-900/40 p-5 space-y-3 hover:border-indigo-500/30 transition">
                <div className="h-10 w-10 rounded-xl bg-zinc-100 dark:bg-zinc-800 flex items-center justify-center shrink-0">
                  {col.icon}
                </div>
                <h4 className="font-bold text-sm text-zinc-900 dark:text-zinc-100">{col.title}</h4>
                <p className="text-xs text-zinc-500 dark:text-zinc-400 leading-relaxed">{col.desc}</p>
              </div>
            ))}
          </div>
        </section>

        {/* Pricing Tiers */}
        <section id="pricing" className="space-y-12">
          <div className="text-center space-y-3 max-w-xl mx-auto">
            <h2 className="text-2xl md:text-3xl font-extrabold tracking-tight">Simple, Transparent Pricing</h2>
            <p className="text-sm text-zinc-500 dark:text-zinc-400">Choose the capability that meets your workflow intensity. Upgrades can be performed dynamically.</p>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-2 gap-8 max-w-3xl mx-auto">
            
            {/* Standard Tier */}
            <div className="rounded-2xl border border-zinc-200 dark:border-zinc-800 bg-white dark:bg-zinc-900 p-6 flex flex-col justify-between">
              <div className="space-y-4">
                <div>
                  <h3 className="font-bold text-lg">Standard Explorer</h3>
                  <p className="text-xs text-zinc-500">Perfect to test standard conversation features.</p>
                </div>
                <div className="text-3xl font-bold">$0 <span className="text-xs text-zinc-500 font-normal">/ forever</span></div>
                
                <ul className="text-xs space-y-2 text-zinc-600 dark:text-zinc-400 pt-2">
                  <li className="flex items-center gap-2"><Check className="w-4 h-4 text-indigo-500" /> Limited daily prompt generations</li>
                  <li className="flex items-center gap-2"><Check className="w-4 h-4 text-indigo-500" /> Accessible standard Gemini Flash logic</li>
                  <li className="flex items-center gap-2"><Check className="w-4 h-4 text-indigo-500" /> Basic text inputs</li>
                  <li className="text-zinc-400 line-through flex items-center gap-2">✕ Custom system instructions setting</li>
                  <li className="text-zinc-400 line-through flex items-center gap-2">✕ Public shared links database entry</li>
                </ul>
              </div>

              <div className="pt-6">
                <button
                  id="standard-tier-signin-btn"
                  onClick={onSignInWithGoogle}
                  className="w-full rounded-xl border border-indigo-600 text-indigo-600 hover:bg-indigo-50 dark:hover:bg-indigo-950/20 py-2.5 text-xs font-bold transition"
                >
                  Get Started Free
                </button>
              </div>
            </div>

            {/* Premium Pro Tier */}
            <div className="rounded-2xl border-2 border-indigo-600 bg-indigo-50/10 dark:bg-indigo-950/5 p-6 flex flex-col justify-between relative overflow-hidden">
              <div className="absolute top-3 right-3 bg-indigo-600 text-white text-[10px] font-bold px-2 py-0.5 rounded uppercase">Highly Popular</div>
              
              <div className="space-y-4">
                <div>
                  <h3 className="font-bold text-lg flex items-center gap-1">Professional Client <Crown className="w-4 h-4 text-amber-500" /></h3>
                  <p className="text-xs text-zinc-500">Ultimate power containing unbridled multimodal capabilities.</p>
                </div>
                <div className="text-3xl font-bold">$19 <span className="text-xs text-zinc-500 font-normal">/ mon</span></div>

                <ul className="text-xs space-y-2 text-zinc-600 dark:text-zinc-400 pt-2">
                  <li className="flex items-center gap-2"><Check className="w-4 h-4 text-indigo-500" /> Unlimited prompt replies</li>
                  <li className="flex items-center gap-2"><Check className="w-4 h-4 text-indigo-500" /> Access professional Gemini Pro models</li>
                  <li className="flex items-center gap-2"><Check className="w-4 h-4 text-indigo-500" /> Upload PDF, text, audio, images</li>
                  <li className="flex items-center gap-2"><Check className="w-4 h-4 text-indigo-500" /> Configure custom AI chatbot templates</li>
                  <li className="flex items-center gap-2"><Check className="w-4 h-4 text-indigo-500" /> Generate public link sharing</li>
                  <li className="flex items-center gap-2"><Check className="w-4 h-4 text-indigo-500" /> Socrates & code tutor specialist modes</li>
                </ul>
              </div>

              <div className="pt-6">
                <button
                  id="premium-tier-checkout-btn"
                  onClick={onSignInWithGoogle}
                  className="w-full rounded-xl bg-indigo-600 hover:bg-indigo-700 text-white shadow-xl py-2.5 text-xs font-bold transition"
                >
                  Upgrade to Professional Plan
                </button>
              </div>
            </div>

          </div>
        </section>

      </main>

      {/* Footer */}
      <footer className="border-t border-zinc-150 dark:border-zinc-800 bg-white dark:bg-zinc-950 px-6 py-8 text-center text-xs text-zinc-400 dark:text-zinc-500">
        <div className="max-w-6xl mx-auto flex flex-col md:flex-row items-center justify-between gap-4">
          <div className="flex items-center gap-1.5 font-bold font-sans">
            <span className="text-zinc-600 dark:text-zinc-300">Universe AI Inc • © 2026</span>
          </div>
          <div className="flex gap-4">
            <span>Enterprise SLA</span>
            <span>Privacy Guidelines</span>
            <span>Developer API SLA</span>
          </div>
        </div>
      </footer>

    </div>
  );
}
