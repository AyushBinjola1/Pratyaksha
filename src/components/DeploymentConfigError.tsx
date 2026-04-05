import { supabaseConfigError } from "@/integrations/supabase/client";

export function DeploymentConfigError() {
  return (
    <div className="min-h-screen bg-slate-950 text-slate-100 flex items-center justify-center px-6">
      <div className="w-full max-w-2xl rounded-3xl border border-cyan-500/20 bg-slate-900/90 p-8 shadow-2xl shadow-cyan-950/30">
        <p className="font-mono text-xs uppercase tracking-[0.3em] text-cyan-400">Deployment Config Required</p>
        <h1 className="mt-4 text-3xl font-semibold text-white">This Vercel build is missing Supabase environment variables.</h1>
        <p className="mt-4 text-sm leading-7 text-slate-300">
          The app loaded, but authentication cannot start because the public Supabase config is missing.
        </p>
        <div className="mt-6 rounded-2xl border border-amber-400/20 bg-amber-500/10 px-4 py-3 font-mono text-sm text-amber-200">
          {supabaseConfigError}
        </div>
        <div className="mt-6 space-y-3 text-sm text-slate-300">
          <p>Add these variables in your Vercel project settings, then redeploy:</p>
          <pre className="overflow-x-auto rounded-2xl border border-slate-800 bg-slate-950/80 p-4 text-cyan-300">VITE_SUPABASE_URL=...
VITE_SUPABASE_ANON_KEY=...</pre>
          <p>If you use a publishable key instead, set `VITE_SUPABASE_PUBLISHABLE_KEY`.</p>
        </div>
      </div>
    </div>
  );
}
