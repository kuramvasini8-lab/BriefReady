import React, { useEffect } from 'react';
import { Link, useLocation } from 'react-router-dom';
import {
  AlertTriangle,
  ArrowRight,
  CheckCircle2,
  FileSearch,
  FileText,
  HelpCircle,
  MessageSquareQuote,
  ShieldAlert,
  ShieldCheck,
  Sparkles,
  Target,
} from 'lucide-react';
import Navbar from '../components/Navbar';
import Footer from '../components/Footer';

const BENEFITS = [
  {
    icon: FileSearch,
    title: 'Identify missing information',
    description:
      'Spot critical gaps like payment methods, user roles, delivery workflows, and deadlines before writing a single line of code.',
    tone: 'bg-indigo-50 text-indigo-600 ring-indigo-200/70',
  },
  {
    icon: ShieldCheck,
    title: 'Prevent incorrect assumptions',
    description:
      'The Assumption Firewall blocks unverified AI guesses from ever sneaking into your confirmed project requirements.',
    tone: 'bg-emerald-50 text-emerald-600 ring-emerald-200/70',
  },
  {
    icon: HelpCircle,
    title: 'Communicate clearly with clients',
    description:
      'Send crisp, prioritized clarification questions ready for WhatsApp or email, and align on a structured brief everyone understands.',
    tone: 'bg-violet-50 text-violet-600 ring-violet-200/70',
  },
];

const STEPS = [
  {
    num: '01',
    title: 'Paste your client request',
    desc: 'Drop in informal messages from WhatsApp, email, or meeting notes.',
  },
  {
    num: '02',
    title: 'Analyse requirements using AI',
    desc: 'Gemini parses the message against strict evidence-only instructions.',
  },
  {
    num: '03',
    title: 'Identify confirmed, unclear and missing info',
    desc: 'Separate verified facts from vague wording and important gaps.',
  },
  {
    num: '04',
    title: 'Generate clarification questions',
    desc: 'Get prioritized questions tied directly to unresolved decisions.',
  },
  {
    num: '05',
    title: 'Create an editable project brief',
    desc: 'Edit, track deliverables, and copy a client-ready brief in seconds.',
  },
];

const FEATURES = [
  {
    icon: Sparkles,
    title: 'Intelligent Requirement Extraction',
    desc: 'Transforms messy informal client messages into structured, categorized requirement cards.',
  },
  {
    icon: ShieldCheck,
    title: 'Assumption Firewall',
    desc: 'Strictly separates verified facts, unclear phrasing, missing decisions, and optional AI suggestions.',
  },
  {
    icon: MessageSquareQuote,
    title: 'Evidence-Based Analysis',
    desc: 'Every confirmed quote is verified verbatim against the original text on the backend.',
  },
  {
    icon: ShieldAlert,
    title: 'Scope Risk Radar',
    desc: 'Prioritises high, medium, and low planning risks with actionable clarification guidance.',
  },
  {
    icon: HelpCircle,
    title: 'Smart Client Question Builder',
    desc: 'Builds editable, copy-ready Critical, Important, and Additional questions for your client.',
  },
  {
    icon: FileText,
    title: 'Editable Project Brief',
    desc: 'Generates a polished 11-section brief with interactive deliverables checklist and instant copy.',
  },
];

export default function LandingPage() {
  const location = useLocation();

  useEffect(() => {
    if (!location.hash) return;
    const target = document.querySelector(location.hash);
    if (target) {
      target.scrollIntoView({ behavior: 'smooth', block: 'start' });
    }
  }, [location.hash]);

  const scrollToHowItWorks = () => {
    document.getElementById('how-it-works')?.scrollIntoView({ behavior: 'smooth' });
  };

  return (
    <div id="top" className="min-h-screen flex flex-col bg-[#F8FAFC]">
      <Navbar />

      <main className="flex-1">
        {/* Hero */}
        <section className="relative overflow-hidden border-b border-slate-200/80 bg-white bg-grid-subtle">
          <div className="pointer-events-none absolute -top-32 left-1/2 h-[420px] w-[780px] -translate-x-1/2 rounded-full bg-gradient-to-tr from-indigo-200/40 via-violet-200/35 to-sky-100/30 blur-3xl" />

          <div className="relative mx-auto max-w-7xl px-4 pb-20 pt-16 sm:px-6 sm:pt-24 lg:px-8">
            <div className="mx-auto max-w-3xl text-center">
              <div className="inline-flex items-center gap-2 rounded-full border border-indigo-200/80 bg-indigo-50/80 px-3.5 py-1 text-xs font-semibold text-indigo-700">
                <ShieldCheck className="h-3.5 w-3.5" />
                Powered by Gemini AI &amp; the Assumption Firewall
              </div>

              <h1 className="mt-6 text-4xl font-extrabold tracking-tight text-slate-900 sm:text-5xl lg:text-6xl lg:leading-[1.08]">
                Turn Unclear Requirements Into{' '}
                <span className="bg-gradient-to-r from-indigo-600 to-violet-600 bg-clip-text text-transparent">
                  Clear Project Briefs.
                </span>
              </h1>

              <p className="mx-auto mt-5 max-w-2xl text-base leading-relaxed text-slate-600 sm:text-lg">
                Understand what your client really needs before development begins.
                Identify missing details, detect scope risks and create structured
                project briefs with AI.
              </p>

              <div className="mt-8 flex flex-col items-center justify-center gap-3 sm:flex-row">
                <Link
                  to="/analyze"
                  className="inline-flex w-full items-center justify-center gap-2 rounded-xl bg-gradient-to-r from-indigo-600 to-violet-600 px-6 py-3.5 text-sm font-semibold text-white shadow-lg shadow-indigo-500/20 transition hover:from-indigo-700 hover:to-violet-700 sm:w-auto"
                >
                  Analyse a Project
                  <ArrowRight className="h-4 w-4" />
                </Link>
                <button
                  type="button"
                  onClick={scrollToHowItWorks}
                  className="inline-flex w-full items-center justify-center gap-2 rounded-xl border border-slate-200 bg-white px-6 py-3.5 text-sm font-semibold text-slate-700 shadow-soft transition hover:border-slate-300 hover:bg-slate-50 sm:w-auto"
                >
                  Explore How It Works
                </button>
              </div>
            </div>

            {/* Product Dashboard Preview */}
            <div className="mx-auto mt-14 max-w-5xl rounded-2xl border border-slate-200/90 bg-white p-2 shadow-elevated sm:p-3">
              <div className="rounded-xl border border-slate-100 bg-slate-50/70 p-4 sm:p-6">
                {/* Mock window top bar */}
                <div className="flex flex-wrap items-center justify-between gap-3 border-b border-slate-200/80 pb-4">
                  <div className="flex items-center gap-2">
                    <span className="h-2.5 w-2.5 rounded-full bg-rose-400" />
                    <span className="h-2.5 w-2.5 rounded-full bg-amber-400" />
                    <span className="h-2.5 w-2.5 rounded-full bg-emerald-400" />
                    <span className="ml-2 text-xs font-semibold text-slate-700">
                      Preview · Modern E-Commerce Store
                    </span>
                  </div>
                  <span className="inline-flex items-center gap-1 rounded-full bg-emerald-50 px-2.5 py-0.5 text-[11px] font-semibold text-emerald-700 ring-1 ring-inset ring-emerald-200">
                    <ShieldCheck className="h-3 w-3" />
                    Assumption Firewall Active
                  </span>
                </div>

                {/* Preview metric tiles */}
                <div className="mt-4 grid grid-cols-2 gap-3 sm:grid-cols-4">
                  {[
                    { label: 'Confirmed', value: '5', tone: 'text-emerald-700 bg-emerald-50 border-emerald-200' },
                    { label: 'Unclear', value: '4', tone: 'text-amber-800 bg-amber-50 border-amber-200' },
                    { label: 'Missing', value: '7', tone: 'text-indigo-700 bg-indigo-50 border-indigo-200' },
                    { label: 'High Risks', value: '3', tone: 'text-rose-700 bg-rose-50 border-rose-200' },
                  ].map((m) => (
                    <div key={m.label} className={`rounded-lg border px-3.5 py-3 ${m.tone}`}>
                      <p className="text-xl font-bold">{m.value}</p>
                      <p className="text-[11px] font-semibold uppercase tracking-wide opacity-80">
                        {m.label}
                      </p>
                    </div>
                  ))}
                </div>

                {/* Preview cards */}
                <div className="mt-4 grid grid-cols-1 gap-3 md:grid-cols-3">
                  <div className="rounded-xl border border-emerald-200 bg-white p-4">
                    <div className="flex items-center gap-1.5 text-[11px] font-bold uppercase text-emerald-700">
                      <CheckCircle2 className="h-3.5 w-3.5" />
                      Confirmed
                    </div>
                    <p className="mt-2 text-sm font-semibold text-slate-900">
                      Product Purchasing
                    </p>
                    <p className="mt-1 rounded bg-emerald-50 px-2 py-1 text-xs italic text-slate-700">
                      “browse products, add items to their cart and purchase them.”
                    </p>
                  </div>

                  <div className="rounded-xl border border-amber-200 bg-white p-4">
                    <div className="flex items-center gap-1.5 text-[11px] font-bold uppercase text-amber-700">
                      <AlertTriangle className="h-3.5 w-3.5" />
                      Unclear
                    </div>
                    <p className="mt-2 text-sm font-semibold text-slate-900">
                      Modern Design &amp; Speed
                    </p>
                    <p className="mt-1 text-xs text-slate-600">
                      “modern” and “load quickly” lack references or measurable targets.
                    </p>
                  </div>

                  <div className="rounded-xl border border-rose-200 bg-white p-4">
                    <div className="flex items-center gap-1.5 text-[11px] font-bold uppercase text-rose-700">
                      <ShieldAlert className="h-3.5 w-3.5" />
                      Missing · High Risk
                    </div>
                    <p className="mt-2 text-sm font-semibold text-slate-900">
                      Payment Integration Undefined
                    </p>
                    <p className="mt-1 text-xs text-slate-600">
                      Payment methods, accounts &amp; deadline must be confirmed first.
                    </p>
                  </div>
                </div>
              </div>
            </div>
          </div>
        </section>

        {/* Problem & Benefits */}
        <section id="about" className="mx-auto max-w-7xl px-4 py-20 sm:px-6 lg:px-8">
          <div className="mx-auto max-w-3xl text-center">
            <span className="inline-flex items-center gap-1.5 rounded-full bg-rose-50 px-3 py-1 text-xs font-semibold text-rose-700 ring-1 ring-inset ring-rose-200">
              <Target className="h-3.5 w-3.5" />
              The Problem
            </span>
            <h2 className="mt-4 text-3xl font-bold tracking-tight text-slate-900 sm:text-4xl">
              Unclear requirements lead to misunderstandings, unnecessary revisions and project delays.
            </h2>
            <p className="mt-4 text-base text-slate-600">
              Freelancers, startups, and student teams routinely receive informal briefs over WhatsApp or email. BriefReady turns those first messages into reliable, verifiable project foundations.
            </p>
          </div>

          <div className="mt-12 grid grid-cols-1 gap-6 md:grid-cols-3">
            {BENEFITS.map((benefit) => {
              const Icon = benefit.icon;
              return (
                <div
                  key={benefit.title}
                  className="rounded-2xl border border-slate-200 bg-white p-6 shadow-soft transition hover:border-indigo-200 hover:shadow-card"
                >
                  <span
                    className={`flex h-11 w-11 items-center justify-center rounded-xl ring-1 ring-inset ${benefit.tone}`}
                  >
                    <Icon className="h-5 w-5" />
                  </span>
                  <h3 className="mt-4 text-lg font-bold text-slate-900">
                    {benefit.title}
                  </h3>
                  <p className="mt-2 text-sm leading-relaxed text-slate-600">
                    {benefit.description}
                  </p>
                </div>
              );
            })}
          </div>
        </section>

        {/* How It Works */}
        <section
          id="how-it-works"
          className="border-y border-slate-200 bg-white py-20"
        >
          <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8">
            <div className="mx-auto max-w-2xl text-center">
              <span className="text-xs font-bold uppercase tracking-wider text-indigo-600">
                How It Works
              </span>
              <h2 className="mt-2 text-3xl font-bold tracking-tight text-slate-900 sm:text-4xl">
                From raw message to approved brief in 5 steps
              </h2>
            </div>

            <div className="mt-12 grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-5">
              {STEPS.map((step) => (
                <div
                  key={step.num}
                  className="relative rounded-2xl border border-slate-200 bg-slate-50/60 p-5 transition hover:border-indigo-200 hover:bg-white hover:shadow-soft"
                >
                  <span className="text-2xl font-extrabold text-indigo-600/30">
                    {step.num}
                  </span>
                  <h3 className="mt-3 text-sm font-bold text-slate-900">
                    {step.title}
                  </h3>
                  <p className="mt-1.5 text-xs leading-relaxed text-slate-600">
                    {step.desc}
                  </p>
                </div>
              ))}
            </div>
          </div>
        </section>

        {/* Features */}
        <section id="features" className="mx-auto max-w-7xl px-4 py-20 sm:px-6 lg:px-8">
          <div className="mx-auto max-w-2xl text-center">
            <span className="text-xs font-bold uppercase tracking-wider text-indigo-600">
              Features
            </span>
            <h2 className="mt-2 text-3xl font-bold tracking-tight text-slate-900 sm:text-4xl">
              Built for accuracy, clarity, and trust
            </h2>
            <p className="mt-3 text-sm text-slate-600 sm:text-base">
              Every module works together to protect your team from hidden scope creep and unverified assumptions.
            </p>
          </div>

          <div className="mt-12 grid grid-cols-1 gap-6 sm:grid-cols-2 lg:grid-cols-3">
            {FEATURES.map((feat) => {
              const Icon = feat.icon;
              return (
                <div
                  key={feat.title}
                  className="rounded-2xl border border-slate-200 bg-white p-6 shadow-soft transition hover:border-indigo-200 hover:shadow-card"
                >
                  <div className="flex h-10 w-10 items-center justify-center rounded-lg bg-indigo-50 text-indigo-600">
                    <Icon className="h-5 w-5" />
                  </div>
                  <h3 className="mt-4 text-base font-bold text-slate-900">
                    {feat.title}
                  </h3>
                  <p className="mt-1.5 text-sm leading-relaxed text-slate-600">
                    {feat.desc}
                  </p>
                </div>
              );
            })}
          </div>
        </section>

        {/* Final CTA */}
        <section className="mx-auto max-w-7xl px-4 pb-20 sm:px-6 lg:px-8">
          <div className="relative overflow-hidden rounded-3xl bg-gradient-to-br from-slate-900 via-indigo-950 to-violet-950 px-6 py-16 text-center text-white shadow-elevated sm:px-12">
            <div className="pointer-events-none absolute -right-16 -top-16 h-64 w-64 rounded-full bg-indigo-500/20 blur-3xl" />
            <div className="pointer-events-none absolute -bottom-16 -left-16 h-64 w-64 rounded-full bg-violet-500/20 blur-3xl" />

            <h2 className="relative text-3xl font-bold tracking-tight sm:text-4xl">
              Start Your Project Review Today.
            </h2>
            <p className="relative mx-auto mt-3 max-w-xl text-sm text-slate-300 sm:text-base">
              Paste your next client request and get verified requirements, risk flags, clarification questions, and an editable project brief in moments.
            </p>
            <div className="relative mt-8 flex justify-center">
              <Link
                to="/analyze"
                className="inline-flex items-center gap-2 rounded-xl bg-white px-6 py-3.5 text-sm font-bold text-slate-900 shadow-lg transition hover:bg-indigo-50"
              >
                Analyse a Project
                <ArrowRight className="h-4 w-4 text-indigo-600" />
              </Link>
            </div>
          </div>
        </section>
      </main>

      <Footer />
    </div>
  );
}
