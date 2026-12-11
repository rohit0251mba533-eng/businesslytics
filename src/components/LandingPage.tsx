import React, { useState } from 'react';
import { ArrowRight, Building2, CheckCircle2, Database, FileSpreadsheet, Layers, ShieldCheck, TrendingUp } from 'lucide-react';

interface LandingPageProps {
  onOpenAuth: (mode: 'login' | 'register') => void;
}

export function LandingPage({ onOpenAuth }: LandingPageProps) {
  const [heroImgFailed, setHeroImgFailed] = useState(false);
  const [boardroomImgFailed, setBoardroomImgFailed] = useState(false);

  return (
    <div className="min-h-screen bg-[#0B1221] text-slate-100">
      {/* Top Bar Contract: Brand wordmark — 5 single-line nav links — 1 primary CTA */}
      <header className="sticky top-0 z-40 bg-[#0B1221]/95 backdrop-blur border-b border-slate-800/80">
        <div className="max-w-7xl mx-auto px-6 h-16 flex items-center justify-between gap-8">
          <a
            href="#top"
            className="text-lg font-bold tracking-tight text-white font-display whitespace-nowrap shrink-0"
          >
            Businesslytics
          </a>

          <nav className="hidden md:flex items-center gap-7 text-sm font-medium text-slate-300">
            <a href="#capabilities" className="hover:text-white transition-colors whitespace-nowrap shrink-0">
              Capabilities
            </a>
            <a href="#workflow" className="hover:text-white transition-colors whitespace-nowrap shrink-0">
              How It Works
            </a>
            <a href="#realestate" className="hover:text-white transition-colors whitespace-nowrap shrink-0">
              Real Estate
            </a>
            <a href="#stack" className="hover:text-white transition-colors whitespace-nowrap shrink-0">
              Tech Stack
            </a>
            <button
              type="button"
              onClick={() => onOpenAuth('login')}
              className="hover:text-white transition-colors whitespace-nowrap shrink-0 cursor-pointer"
            >
              Login
            </button>
          </nav>

          <div className="flex items-center gap-3 shrink-0">
            <button
              type="button"
              onClick={() => onOpenAuth('register')}
              className="px-4 py-2 rounded-lg bg-blue-600 hover:bg-blue-500 text-white text-sm font-semibold transition-colors whitespace-nowrap shrink-0 cursor-pointer"
            >
              Get Started
            </button>
          </div>
        </div>
      </header>

      {/* Hero Section */}
      <main id="top">
        <section className="max-w-7xl mx-auto px-6 pt-14 pb-20 lg:pt-20 lg:pb-24">
          <div className="grid lg:grid-cols-12 gap-12 items-stretch">
            <div className="lg:col-span-6 flex flex-col justify-center">
              <p className="text-xs font-medium tracking-wide text-blue-400 mb-4">
                Real Estate &amp; Enterprise Decision Intelligence · Automated Data Profiling
              </p>
              <h1 className="font-display text-4xl sm:text-5xl font-bold tracking-tight text-white leading-[1.12] text-balance mb-6">
                Transform Raw Data Into Intelligent Business Decisions.
              </h1>
              <p className="text-base sm:text-lg text-slate-300 leading-relaxed mb-8 max-w-xl">
                Upload raw property portfolios, transaction ledgers, or unseen CSV and Excel datasets. Businesslytics profiles every column mathematically, diagnoses data quality risks, and pairs statistical rigor with Gemini-powered algorithm selection.
              </p>

              <div className="flex flex-wrap items-center gap-4">
                <button
                  type="button"
                  onClick={() => onOpenAuth('register')}
                  className="inline-flex items-center gap-2 px-6 py-3 rounded-lg bg-blue-600 hover:bg-blue-500 text-white text-sm font-semibold transition-colors whitespace-nowrap shrink-0 cursor-pointer"
                >
                  Get Started
                  <ArrowRight className="w-4 h-4" />
                </button>
                <button
                  type="button"
                  onClick={() => onOpenAuth('login')}
                  className="inline-flex items-center gap-2 px-6 py-3 rounded-lg bg-slate-900 hover:bg-slate-800 border border-slate-700 text-slate-100 text-sm font-semibold transition-colors whitespace-nowrap shrink-0 cursor-pointer"
                >
                  Sign In to Workspace
                </button>
              </div>
            </div>

            <div className="lg:col-span-6 flex">
              <div className="relative w-full rounded-xl overflow-hidden border border-slate-800 bg-slate-900 min-h-[300px] lg:min-h-[380px]">
                {!heroImgFailed ? (
                  <img
                    src="/src/assets/images/hero_realestate_analytics_1797012772580.jpg"
                    alt="Architectural commercial real estate skyline overlooking harbor at dusk"
                    referrerPolicy="no-referrer"
                    onError={() => setHeroImgFailed(true)}
                    className="w-full h-full object-cover"
                  />
                ) : (
                  <div className="w-full h-full bg-gradient-to-br from-slate-900 via-[#101C36] to-slate-950 flex flex-col items-center justify-center p-8 text-center">
                    <Building2 className="w-12 h-12 text-blue-400 mb-3" />
                    <p className="text-sm font-medium text-slate-300">Commercial &amp; Residential Portfolio Analytics</p>
                  </div>
                )}
                <div className="absolute inset-0 bg-gradient-to-t from-[#0B1221]/90 via-[#0B1221]/25 to-transparent" />
                <div className="absolute bottom-0 inset-x-0 p-6">
                  <p className="text-xs text-slate-300 mb-1">
                    Full-Row CSV &amp; Multi-Sheet Excel Engine · Server-Side Gemini Advisor
                  </p>
                  <p className="text-sm font-semibold text-white">
                    Built for property valuation, tenant churn, cap-rate forecasting, and unseen tabular datasets.
                  </p>
                </div>
              </div>
            </div>
          </div>

          {/* Grounded Proof Strip Below Hero Split */}
          <div className="mt-12 grid grid-cols-2 lg:grid-cols-4 gap-4 pt-8 border-t border-slate-800/80">
            <div className="p-4 rounded-lg bg-slate-900/60 border border-slate-800">
              <p className="font-mono-tabular text-2xl font-semibold text-white">100%</p>
              <p className="text-xs text-slate-400 mt-1">Row &amp; column coverage during local statistical profiling</p>
            </div>
            <div className="p-4 rounded-lg bg-slate-900/60 border border-slate-800">
              <p className="font-mono-tabular text-2xl font-semibold text-white">10+</p>
              <p className="text-xs text-slate-400 mt-1">Semantic &amp; inferred column types with leakage guards</p>
            </div>
            <div className="p-4 rounded-lg bg-slate-900/60 border border-slate-800">
              <p className="font-mono-tabular text-2xl font-semibold text-white">CSV · XLSX</p>
              <p className="text-xs text-slate-400 mt-1">Multi-sheet Excel parsing &amp; automatic header cleanup</p>
            </div>
            <div className="p-4 rounded-lg bg-slate-900/60 border border-slate-800">
              <p className="font-mono-tabular text-2xl font-semibold text-white">PDF · CSV</p>
              <p className="text-xs text-slate-400 mt-1">Board-ready audit reports and algorithm matrices</p>
            </div>
          </div>
        </section>

        {/* Crisp Light Surface Contrast Band: Capabilities */}
        <section id="capabilities" className="bg-white text-slate-900 py-20 border-y border-slate-200">
          <div className="max-w-7xl mx-auto px-6">
            <div className="max-w-2xl mb-12">
              <p className="text-xs font-semibold tracking-wide text-blue-600 mb-2">
                Core Capabilities
              </p>
              <h2 className="font-display text-3xl sm:text-4xl font-bold tracking-tight text-slate-900 text-balance">
                Every column inspected before a single algorithm is recommended.
              </h2>
            </div>

            <div className="grid md:grid-cols-3 gap-6">
              <div className="p-6 rounded-xl bg-slate-50 border border-slate-200">
                <FileSpreadsheet className="w-5 h-5 text-blue-600 mb-4" />
                <h3 className="font-display text-lg font-semibold text-slate-900 mb-2">
                  01. Genuine Data Profiling
                </h3>
                <p className="text-sm text-slate-600 leading-relaxed">
                  Computes completeness, duplicate rows, IQR outliers, quartiles, skewness, Pearson &amp; Spearman correlations, semantic types, and identifier leakage checks across every uploaded row.
                </p>
              </div>

              <div className="p-6 rounded-xl bg-slate-50 border border-slate-200">
                <TrendingUp className="w-5 h-5 text-indigo-600 mb-4" />
                <h3 className="font-display text-lg font-semibold text-slate-900 mb-2">
                  02. Dynamic Algorithm Ranking
                </h3>
                <p className="text-sm text-slate-600 leading-relaxed">
                  Server-side Gemini analyzes computed metadata to propose supervised or unsupervised objectives, rank algorithms with reasoned suitability indices, and justify preprocessing needs.
                </p>
              </div>

              <div className="p-6 rounded-xl bg-slate-50 border border-slate-200">
                <ShieldCheck className="w-5 h-5 text-blue-600 mb-4" />
                <h3 className="font-display text-lg font-semibold text-slate-900 mb-2">
                  03. Private Cloud History &amp; Reports
                </h3>
                <p className="text-sm text-slate-600 leading-relaxed">
                  Protected by Firebase Authentication and user-scoped Firestore rules. Reopen historical analyses, compare datasets side-by-side, and export formatted PDF and CSV deliverables.
                </p>
              </div>
            </div>
          </div>
        </section>

        {/* Real Estate Business Focus + Editorial Visual */}
        <section id="realestate" className="max-w-7xl mx-auto px-6 py-20">
          <div className="grid lg:grid-cols-12 gap-12 items-center">
            <div className="lg:col-span-5">
              <div className="rounded-xl overflow-hidden border border-slate-800 bg-slate-900 aspect-[4/3]">
                {!boardroomImgFailed ? (
                  <img
                    src="/src/assets/images/feature_property_portfolio_1797012772800.jpg"
                    alt="Modern real estate advisory conference room overlooking city skyline"
                    referrerPolicy="no-referrer"
                    onError={() => setBoardroomImgFailed(true)}
                    className="w-full h-full object-cover"
                  />
                ) : (
                  <div className="w-full h-full flex items-center justify-center bg-slate-900">
                    <Building2 className="w-10 h-10 text-blue-400" />
                  </div>
                )}
              </div>
            </div>

            <div className="lg:col-span-7">
              <p className="text-xs font-medium tracking-wide text-indigo-400 mb-2">
                Real Estate &amp; Cross-Industry Intelligence
              </p>
              <h2 className="font-display text-3xl font-bold text-white tracking-tight text-balance mb-4">
                Built for property portfolios, acquisition teams, and academic evaluation.
              </h2>
              <p className="text-slate-300 text-base leading-relaxed mb-6">
                Whether evaluating residential pricing drivers, commercial lease renewals, mortgage delinquency, or unseen external benchmarks, Businesslytics adapts its statistical tests and model rankings strictly to the evidence inside your uploaded schema.
              </p>

              <div className="grid sm:grid-cols-2 gap-4">
                {[
                  'Automated Valuation & Price-per-SqFt Modeling',
                  'Days-on-Market & Liquidity Risk Forecasting',
                  'Neighborhood & Tenant Segmentation Clustering',
                  'Post-Closing Target Leakage & Identifier Detection',
                ].map((item) => (
                  <div key={item} className="flex items-start gap-2.5 text-sm text-slate-200">
                    <CheckCircle2 className="w-4 h-4 text-blue-400 shrink-0 mt-0.5" />
                    <span>{item}</span>
                  </div>
                ))}
              </div>
            </div>
          </div>
        </section>

        {/* How It Works */}
        <section id="workflow" className="bg-slate-900/60 border-y border-slate-800 py-20">
          <div className="max-w-7xl mx-auto px-6">
            <div className="max-w-2xl mb-12">
              <p className="text-xs font-medium tracking-wide text-blue-400 mb-2">How It Works</p>
              <h2 className="font-display text-3xl font-bold text-white tracking-tight">
                Four auditable stages from raw file to boardroom insight.
              </h2>
            </div>

            <div className="grid sm:grid-cols-2 lg:grid-cols-4 gap-6">
              {[
                {
                  step: '01',
                  title: 'Ingest & Validate',
                  desc: 'Drag-and-drop CSV, XLSX, or XLS files. Select Excel worksheets and sanitize duplicate headers or blank rows.',
                },
                {
                  step: '02',
                  title: 'Compute Full Profile',
                  desc: 'Extract distributions, quartiles, missingness, correlations, outliers, and domain semantic types locally.',
                },
                {
                  step: '03',
                  title: 'Gemini Advisory',
                  desc: 'Secure server routes send computed summaries (with user consent) to synthesize objectives and ranked models.',
                },
                {
                  step: '04',
                  title: 'Export & Persist',
                  desc: 'Download complete PDF reports and CSV comparison tables, and save summaries to private Firestore history.',
                },
              ].map((item) => (
                <div key={item.step} className="p-6 rounded-xl bg-[#0B1221] border border-slate-800">
                  <p className="font-mono-tabular text-xs font-semibold text-blue-400 mb-3">{item.step}</p>
                  <h3 className="font-display text-base font-semibold text-white mb-2">{item.title}</h3>
                  <p className="text-sm text-slate-400 leading-relaxed">{item.desc}</p>
                </div>
              ))}
            </div>
          </div>
        </section>

        {/* Technology Stack */}
        <section id="stack" className="max-w-7xl mx-auto px-6 py-20">
          <div className="flex flex-col lg:flex-row lg:items-end justify-between gap-6 mb-10">
            <div>
              <p className="text-xs font-medium tracking-wide text-blue-400 mb-2">Architecture</p>
              <h2 className="font-display text-3xl font-bold text-white tracking-tight">
                Modern full-stack data engineering foundation.
              </h2>
            </div>
            <button
              type="button"
              onClick={() => onOpenAuth('register')}
              className="inline-flex items-center gap-2 px-5 py-2.5 rounded-lg bg-blue-600 hover:bg-blue-500 text-white text-sm font-semibold transition-colors self-start cursor-pointer"
            >
              Launch Advisory Workspace
              <ArrowRight className="w-4 h-4" />
            </button>
          </div>

          <div className="grid sm:grid-cols-2 lg:grid-cols-3 gap-4">
            {[
              { name: 'React & TypeScript', detail: 'Strict typed analytical UI with responsive Recharts visualizations' },
              { name: 'PapaParse & SheetJS', detail: 'Client-side streaming CSV and multi-worksheet XLSX/XLS ingestion' },
              { name: 'Google Gemini API', detail: 'Server-side Express proxy enforcing structured JSON schema output' },
              { name: 'Firebase Auth & Firestore', detail: 'Google & Email authentication with owner-isolated security rules' },
              { name: 'jsPDF & AutoTable', detail: 'Formatted multi-section executive PDF and CSV matrix exports' },
              { name: 'Tailwind CSS', detail: 'High-contrast dark navy and crisp white enterprise interface' },
            ].map((tech) => (
              <div key={tech.name} className="p-5 rounded-xl bg-slate-900/70 border border-slate-800 flex items-start gap-3.5">
                <div className="w-9 h-9 rounded-lg bg-slate-800 flex items-center justify-center shrink-0 text-blue-400">
                  {tech.name.includes('Firebase') ? <Database className="w-4 h-4" /> : <Layers className="w-4 h-4" />}
                </div>
                <div>
                  <h3 className="text-sm font-semibold text-white">{tech.name}</h3>
                  <p className="text-xs text-slate-400 mt-1 leading-relaxed">{tech.detail}</p>
                </div>
              </div>
            ))}
          </div>
        </section>
      </main>

      {/* Quiet Footer */}
      <footer className="border-t border-slate-800 py-8">
        <div className="max-w-7xl mx-auto px-6 flex flex-col sm:flex-row items-center justify-between gap-4 text-xs text-slate-400">
          <p>Businesslytics — AI-Powered Data Analytics Advisor</p>
          <div className="flex items-center gap-4">
            <span>Transform Raw Data Into Intelligent Business Decisions.</span>
            <span aria-hidden="true">·</span>
            <button
              type="button"
              onClick={() => onOpenAuth('login')}
              className="text-slate-300 hover:text-white transition-colors cursor-pointer"
            >
              Account Sign In
            </button>
          </div>
        </div>
      </footer>
    </div>
  );
}
