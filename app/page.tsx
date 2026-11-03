import Link from "next/link";

import { getCurrentUser } from "@/lib/auth";

const pillars = [
  { title: "Requests", description: "Capture incoming work with structured intake." },
  { title: "Processes", description: "Turn intake into deterministic steps." },
  { title: "Outcomes", description: "Move work to completion with clear accountability." },
];

const workflowStages = [
  "Workspace setup",
  "Form intake",
  "Request creation",
  "Tasking and activity",
  "Workflow execution",
];

export default async function Home() {
  const user = await getCurrentUser();

  return (
    <main className="min-h-screen bg-stone-50 text-slate-900">
      <div className="mx-auto max-w-6xl px-6 py-20">
        <header className="mb-16 flex items-center justify-between border-b border-slate-200 pb-6">
          <div>
            <p className="text-xs font-semibold uppercase tracking-[0.2em] text-slate-500">
              Nodi
            </p>
            <h1 className="mt-2 text-3xl font-semibold tracking-tight sm:text-4xl">
              Keep business moving.
            </h1>
          </div>

          <div className="flex items-center gap-3">
            {user ? (
              <Link href="/dashboard" className="rounded-xl bg-slate-900 px-4 py-2.5 text-sm font-medium text-white transition hover:bg-slate-700">
                Open dashboard
              </Link>
            ) : (
              <>
                <Link href="/login" className="rounded-xl border border-slate-200 bg-white px-4 py-2.5 text-sm font-medium text-slate-700 transition hover:border-slate-300">
                  Sign in
                </Link>
                <Link href="/signup" className="rounded-xl bg-slate-900 px-4 py-2.5 text-sm font-medium text-white transition hover:bg-slate-700">
                  Create account
                </Link>
              </>
            )}
          </div>
        </header>

        <section className="grid gap-10 lg:grid-cols-[1.2fr_0.8fr] lg:items-end">
          <div>
            <p className="mb-4 inline-flex rounded-full border border-emerald-200 bg-emerald-50 px-3 py-1 text-xs font-medium uppercase tracking-[0.2em] text-emerald-700">
              Request → Process → Action → Outcome
            </p>
            <h2 className="max-w-2xl text-5xl font-semibold tracking-tight text-slate-950">
              A calmer way to manage repeatable business work.
            </h2>
            <p className="mt-6 max-w-xl text-lg leading-8 text-slate-600">
              Nodi captures live intake, keeps work organized by workspace, and creates a
              solid foundation for structured operations without sacrificing clarity.
            </p>
          </div>

          <div className="rounded-2xl border border-slate-200 bg-white p-6 shadow-[0_10px_35px_rgba(15,23,42,0.06)]">
            <p className="text-sm font-medium uppercase tracking-[0.18em] text-slate-500">
              Foundation status
            </p>
            <ul className="mt-5 space-y-3 text-sm text-slate-700">
              {workflowStages.map((stage) => (
                <li key={stage} className="flex items-center gap-3">
                  <span className="h-2.5 w-2.5 rounded-full bg-emerald-500" />
                  <span>{stage}</span>
                </li>
              ))}
            </ul>
          </div>
        </section>

        <section className="mt-16 grid gap-6 md:grid-cols-3">
          {pillars.map((pillar) => (
            <article key={pillar.title} className="rounded-2xl border border-slate-200 bg-white p-6 shadow-sm">
              <p className="text-xs font-semibold uppercase tracking-[0.2em] text-slate-500">
                {pillar.title}
              </p>
              <p className="mt-3 text-base leading-7 text-slate-700">{pillar.description}</p>
            </article>
          ))}
        </section>

        <section className="mt-16 rounded-3xl border border-slate-200 bg-slate-950 p-8 text-slate-50 shadow-[0_18px_45px_rgba(15,23,42,0.12)]">
          <p className="text-xs font-semibold uppercase tracking-[0.2em] text-slate-400">
            Day 0 engineering foundation
          </p>
          <div className="mt-6 grid gap-6 md:grid-cols-3">
            <div>
              <p className="text-2xl font-semibold">Next.js</p>
              <p className="mt-2 text-sm text-slate-300">App Router base with TypeScript.</p>
            </div>
            <div>
              <p className="text-2xl font-semibold">Prisma</p>
              <p className="mt-2 text-sm text-slate-300">Relational schema and migration-ready design.</p>
            </div>
            <div>
              <p className="text-2xl font-semibold">Workflow</p>
              <p className="mt-2 text-sm text-slate-300">Deterministic business execution model.</p>
            </div>
          </div>
        </section>
      </div>
    </main>
  );
}
