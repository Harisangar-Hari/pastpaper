import type { Metadata } from "next";
import { redirect } from "next/navigation";
import { getSessionUser } from "@/lib/auth";
import { LoginForm } from "@/app/login/login-form";

export const metadata: Metadata = { title: "Sign in" };

const FEATURES = [
  {
    title: "Bilingual by design",
    description: "Write every question in English and Tamil, side by side.",
  },
  {
    title: "Frozen paper snapshots",
    description: "Generated papers stay unchanged even when source questions are edited later.",
  },
  {
    title: "Print-ready exports",
    description: "Download question papers and answer keys as PDF or editable Word files.",
  },
];

export default async function LoginPage() {
  const user = await getSessionUser();
  if (user) redirect("/dashboard");

  return (
    <div className="grid min-h-dvh bg-background lg:grid-cols-[1.05fr_1fr]">
      <section className="relative hidden overflow-hidden bg-slate-950 p-10 text-white lg:flex lg:flex-col lg:justify-between xl:p-14">
        <div
          className="pointer-events-none absolute inset-0 opacity-70"
          style={{
            background:
              "radial-gradient(60% 55% at 15% 10%, rgba(99,102,241,0.45) 0%, transparent 60%), radial-gradient(50% 50% at 90% 90%, rgba(139,92,246,0.35) 0%, transparent 65%)",
          }}
          aria-hidden="true"
        />
        <div className="bg-grid-soft pointer-events-none absolute inset-0 opacity-30" aria-hidden="true" />

        <div className="relative flex items-center gap-3">
          <span className="flex h-11 w-11 items-center justify-center rounded-2xl bg-gradient-to-br from-indigo-500 to-violet-600 text-lg font-bold shadow-lg shadow-indigo-950/50">
            PP
          </span>
          <div className="leading-tight">
            <p className="text-lg font-bold tracking-tight">PastPaper</p>
            <p className="text-[11px] font-medium uppercase tracking-[0.18em] text-slate-400">A/L Question Bank</p>
          </div>
        </div>

        <div className="relative max-w-lg">
          <p className="mb-4 inline-flex items-center gap-2 rounded-full border border-white/15 bg-white/5 px-3 py-1 text-xs font-medium text-indigo-200">
            Built for A/L teachers
          </p>
          <h1 className="text-balance text-4xl font-bold leading-[1.15] tracking-tight xl:text-5xl">
            Your past papers, model papers and answer keys in one calm workspace.
          </h1>
          <p className="mt-5 text-base leading-relaxed text-slate-300">
            Build a reusable bilingual question bank, assemble new papers in minutes, and export polished PDFs and
            Word documents.
          </p>
          <ul className="mt-8 space-y-4">
            {FEATURES.map((feature) => (
              <li key={feature.title} className="flex gap-3">
                <span className="mt-1.5 h-2 w-2 shrink-0 rounded-full bg-indigo-400 shadow-[0_0_0_4px_rgba(129,140,248,0.2)]" />
                <div>
                  <p className="text-sm font-semibold text-white">{feature.title}</p>
                  <p className="mt-0.5 text-sm text-slate-400">{feature.description}</p>
                </div>
              </li>
            ))}
          </ul>
        </div>

        <p className="relative text-xs text-slate-500">Physics · Chemistry · Combined Maths and more</p>
      </section>

      <section className="flex items-center justify-center px-4 py-10 sm:px-8">
        <div className="w-full max-w-md">
          <div className="mb-8 flex items-center gap-3 lg:hidden">
            <span className="flex h-11 w-11 items-center justify-center rounded-2xl bg-gradient-to-br from-indigo-500 to-violet-600 text-lg font-bold text-white shadow-lg shadow-indigo-500/25">
              PP
            </span>
            <div className="leading-tight">
              <p className="text-lg font-bold tracking-tight">PastPaper</p>
              <p className="text-[11px] font-medium uppercase tracking-[0.18em] text-muted-foreground">
                A/L Question Bank
              </p>
            </div>
          </div>
          <LoginForm />
        </div>
      </section>
    </div>
  );
}
