import Link from "next/link";

const features = [
  {
    number: "01",
    title: "Track Laundry",
    description:
      "Follow every laundry request from submission to processing, quality check, and pickup.",
  },
  {
    number: "02",
    title: "Pickup Alerts",
    description:
      "Receive clear notifications when your laundry is ready and confirm your pickup.",
  },
  {
    number: "03",
    title: "Dispute Handling",
    description:
      "Report missing, damaged, or incorrect items with a structured dispute process.",
  },
];

const workflow = [
  "Submit",
  "Tag Verified",
  "Processing",
  "Quality Check",
  "Ready",
  "Pickup",
];

export default function Home() {
  return (
    <main className="min-h-screen overflow-hidden bg-slate-950 text-white">
      {/* Navigation */}
      <nav className="border-b border-white/10">
        <div className="mx-auto flex max-w-7xl items-center justify-between px-5 py-5 sm:px-8">
          <Link
            href="/"
            className="flex items-center gap-3"
            aria-label="Hostel Laundry Management System home"
          >
            <div className="flex h-10 w-10 items-center justify-center rounded-xl bg-blue-600 font-bold shadow-lg shadow-blue-600/20">
              H
            </div>

            <div>
              <p className="text-sm font-bold sm:text-base">
                Hostel Laundry
              </p>
              <p className="text-xs text-slate-500">Management System</p>
            </div>
          </Link>

          <Link
            href="/auth"
            className="rounded-lg border border-white/10 bg-white/5 px-4 py-2 text-sm font-semibold text-slate-200 transition hover:bg-white/10"
          >
            Login
          </Link>
        </div>
      </nav>

      {/* Hero */}
      <section className="relative">
        <div className="absolute left-1/2 top-0 h-80 w-80 -translate-x-1/2 rounded-full bg-blue-600/20 blur-3xl" />

        <div className="relative mx-auto max-w-7xl px-5 pb-20 pt-20 sm:px-8 sm:pt-28 lg:pb-28 lg:pt-32">
          <div className="mx-auto max-w-4xl text-center">
            <div className="mb-7 inline-flex items-center gap-2 rounded-full border border-blue-400/20 bg-blue-500/10 px-4 py-2 text-xs font-semibold uppercase tracking-[0.16em] text-blue-300 sm:text-sm">
              <span className="h-2 w-2 rounded-full bg-blue-400" />
              Hostel Laundry Management System
            </div>

            <h1 className="text-4xl font-bold leading-tight tracking-tight sm:text-6xl lg:text-7xl">
              Manage Your Laundry
              <span className="block text-blue-500">
                Easily & Transparently
              </span>
            </h1>

            <p className="mx-auto mt-7 max-w-2xl text-base leading-7 text-slate-400 sm:text-lg sm:leading-8">
              Submit laundry, track every processing stage, verify tags,
              receive pickup notifications, and resolve issues through one
              transparent system.
            </p>

            <div className="mt-10 flex flex-col justify-center gap-3 sm:flex-row">
              <Link
                href="/auth"
                className="rounded-xl bg-blue-600 px-7 py-3.5 text-sm font-bold shadow-lg shadow-blue-600/20 transition hover:bg-blue-500 focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-blue-400 sm:text-base"
              >
                Login / Register
              </Link>

              <Link
                href="/auth"
                className="rounded-xl border border-white/10 bg-white/5 px-7 py-3.5 text-sm font-bold text-slate-200 transition hover:bg-white/10 focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-blue-400 sm:text-base"
              >
                Get Started
              </Link>
            </div>
          </div>

          {/* System overview */}
          <div className="mx-auto mt-16 max-w-5xl rounded-3xl border border-white/10 bg-white/[0.03] p-4 shadow-2xl shadow-black/20 sm:p-6">
            <div className="rounded-2xl border border-white/10 bg-slate-900/80 p-5 sm:p-7">
              <div className="flex flex-col gap-2 sm:flex-row sm:items-end sm:justify-between">
                <div>
                  <p className="text-xs font-semibold uppercase tracking-[0.15em] text-blue-400">
                    Laundry workflow
                  </p>
                  <h2 className="mt-2 text-xl font-bold sm:text-2xl">
                    Complete visibility from submission to pickup
                  </h2>
                </div>

                <span className="text-xs text-slate-500">
                  Transparent process
                </span>
              </div>

              <div className="mt-8 grid grid-cols-2 gap-3 sm:grid-cols-3 lg:grid-cols-6">
                {workflow.map((step, index) => (
                  <div
                    key={step}
                    className="relative rounded-xl border border-white/10 bg-slate-950/70 p-4"
                  >
                    <p className="text-xs font-bold text-blue-500">
                      0{index + 1}
                    </p>

                    <p className="mt-2 text-sm font-semibold text-slate-200">
                      {step}
                    </p>

                    {index < workflow.length - 1 && (
                      <div className="absolute -right-2 top-1/2 hidden h-px w-2 bg-blue-500/40 lg:block" />
                    )}
                  </div>
                ))}
              </div>
            </div>
          </div>
        </div>
      </section>

      {/* Features */}
      <section className="border-t border-white/10 bg-slate-900/50">
        <div className="mx-auto max-w-7xl px-5 py-20 sm:px-8 lg:py-24">
          <div className="max-w-2xl">
            <p className="text-sm font-semibold uppercase tracking-[0.16em] text-blue-400">
              Why this system
            </p>

            <h2 className="mt-3 text-3xl font-bold tracking-tight sm:text-4xl">
              Everything needed for a transparent laundry process.
            </h2>

            <p className="mt-4 text-sm leading-6 text-slate-400 sm:text-base">
              The system connects students, laundry staff, and administrators
              through a single workflow with clear status and accountability.
            </p>
          </div>

          <div className="mt-10 grid gap-5 md:grid-cols-3">
            {features.map((feature) => (
              <article
                key={feature.number}
                className="group rounded-2xl border border-white/10 bg-slate-950/70 p-6 transition hover:-translate-y-1 hover:border-blue-500/30 hover:bg-slate-900"
              >
                <div className="flex items-center justify-between">
                  <span className="text-sm font-bold text-blue-500">
                    {feature.number}
                  </span>

                  <div className="h-2 w-2 rounded-full bg-blue-500 transition group-hover:scale-125" />
                </div>

                <h3 className="mt-8 text-xl font-bold">{feature.title}</h3>

                <p className="mt-3 text-sm leading-6 text-slate-400">
                  {feature.description}
                </p>
              </article>
            ))}
          </div>
        </div>
      </section>

      {/* Bottom CTA */}
      <section className="border-t border-white/10">
        <div className="mx-auto max-w-4xl px-5 py-20 text-center sm:px-8 lg:py-24">
          <p className="text-sm font-semibold uppercase tracking-[0.16em] text-blue-400">
            Get started
          </p>

          <h2 className="mt-3 text-3xl font-bold tracking-tight sm:text-4xl">
            Make hostel laundry simple and accountable.
          </h2>

          <p className="mx-auto mt-4 max-w-xl text-sm leading-6 text-slate-400 sm:text-base">
            Start managing your laundry requests with clear status updates,
            notifications, and structured dispute handling.
          </p>

          <Link
            href="/auth"
            className="mt-8 inline-flex rounded-xl bg-blue-600 px-7 py-3.5 text-sm font-bold shadow-lg shadow-blue-600/20 transition hover:bg-blue-500 focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-blue-400"
          >
            Get Started
          </Link>
        </div>
      </section>

      {/* Footer */}
      <footer className="border-t border-white/10">
        <div className="mx-auto flex max-w-7xl flex-col gap-2 px-5 py-6 text-center text-xs text-slate-500 sm:flex-row sm:items-center sm:justify-between sm:px-8 sm:text-left">
          <p>Hostel Laundry Management System</p>
          <p>Manage • Track • Verify • Resolve</p>
        </div>
      </footer>
    </main>
  );
}