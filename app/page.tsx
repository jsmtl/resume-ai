"use client";

import Link from "next/link";
import { useState } from "react";

const features = [
  {
    title: "Quiz-Based AI Rewrites",
    bullets: [
      "Basic AI suggestions on every resume for free.",
      "Lifetime Pro unlocks deeper tailoring and ATS insights for that resume.",
    ],
  },
  {
    title: "ATS Previews & Scores",
    bullets: [
      "See how your resume reads to an ATS before you apply.",
      "Pro adds full keyword scorecards and premium layouts.",
    ],
  },
  {
    title: "Customizable Templates",
    bullets: [
      "Start with clean, ATS-friendly templates on the free plan.",
      "Unlock premium designs with Lifetime Pro or the $4.99/month plan.",
    ],
  },
  {
    title: "Fair Pricing, No Traps",
    bullets: [
      "Free Forever: unlimited builds + 5 clean PDFs/month, no watermark.",
      "Upgrade per resume or across all—no hidden subscriptions.",
    ],
  },
];

const templates = new Array(6).fill(0).map((_, idx) => ({
  label: `Template ${idx + 1} – Built Free, Upgraded to Lifetime Pro`,
  badge: "Basic ATS Score: 85%",
}));

const testimonials = [
  {
    name: "Maya R.",
    role: "Product Manager",
    text:
      "5 clean PDFs every month with no watermark. I upgraded one resume to Lifetime Pro for the full ATS view.",
  },
  {
    name: "Luis D.",
    role: "Software Engineer",
    text:
      "The $4.99/month plan gave me unlimited everything while I was applying, and canceling was simple.",
  },
  {
    name: "Sara B.",
    role: "Marketing Lead",
    text:
      "I stopped fighting export limits and focused on the AI and ATS scorecards. Interviews followed.",
  },
];

const faqs = [
  {
    question: "What’s included in Free Forever?",
    answer:
      "Unlimited resume builds and edits, 5 clean PDF/Word downloads per month with no watermark, unlimited watermarked downloads after that, and basic AI rewrites, ATS previews, and starter templates.",
  },
  {
    question: "What do I get with Lifetime Pro?",
    answer:
      "Pay $9.99 once per resume to unlock unlimited clean downloads, unlimited tailoring, full ATS and keyword scorecards, premium templates, and priority processing for that resume.",
  },
  {
    question: "How does the $4.99/month plan work?",
    answer:
      "ResumeSignal Plus turns Pro on across all resumes while it’s active. You get unlimited clean downloads and full ATS/keyword insights everywhere. When you cancel, you revert to Free Forever limits, but any resume you upgraded to Lifetime Pro stays Pro forever.",
  },
  {
    question: "Are there any other upgrades?",
    answer:
      "Need more than 5 clean downloads on a resume? A $5 booster unlocks extra clean exports, and a $5 add-on generates a tailored cover letter. Both are optional and clearly shown before you pay.",
  },
];

function HeroPreview() {
  return (
    <div className="rounded-2xl bg-white/90 backdrop-blur border border-white/40 shadow-xl p-6 max-w-md w-full mx-auto space-y-6">
      <div>
        <div className="h-5 w-2/3 bg-slate-200 rounded-full" />
        <div className="mt-2 h-3 w-1/3 bg-slate-200 rounded-full" />
      </div>
      <div className="rounded-xl border border-slate-100 bg-slate-50 px-4 py-3 space-y-2">
        {new Array(3).fill(0).map((_, idx) => (
          <div key={idx} className="h-3 w-full bg-slate-200 rounded-full" />
        ))}
      </div>
      <div className="flex items-center justify-between rounded-xl border border-slate-100 px-4 py-3">
        <p className="text-sm font-semibold text-slate-700">ATS Score</p>
        <span className="text-lg font-bold text-[#0D9488]">92</span>
      </div>
    </div>
  );
}

export default function LandingPage() {
  const [openFaq, setOpenFaq] = useState<string | null>(faqs[0].question);

  return (
    <div className="relative min-h-screen bg-white text-slate-900">
      <main className="max-w-6xl mx-auto px-4 sm:px-6 lg:px-8 py-12 space-y-24">
        <section className="rounded-3xl bg-gradient-to-br from-[#1E3A8A] to-[#0D9488] text-white px-8 py-12 sm:py-16 flex flex-col lg:flex-row gap-10 items-start">
          <div className="flex-1 space-y-6">
            <h1 className="text-4xl sm:text-5xl font-bold leading-tight">
              This AI resume builder gets you interviews.
            </h1>
            <p className="text-base sm:text-lg text-slate-100 max-w-xl">
              Upload your resume, see your ATS score, and get an optimized version in under 60 seconds. Get 5 clean, no-watermark PDFs every month — no credit card required.
            </p>
            <div className="flex flex-col sm:flex-row gap-4">
              <Link
                href="/app"
                className="inline-flex justify-center rounded-full bg-[#0D9488] text-white px-8 py-3 text-base font-semibold shadow hover:bg-[#0b8077]"
              >
                Start Free – No Card Needed
              </Link>
              <Link
                href="#pricing"
                className="inline-flex justify-center rounded-full border border-white/70 text-white px-8 py-3 text-base font-semibold hover:bg-white/10"
              >
                How Pricing Works
              </Link>
            </div>
            <p className="text-sm text-slate-100">
              Trusted by 1,200+ job seekers • Average ATS scores improved from 41% to 92% • Clear upgrades only when you’re ready
            </p>
          </div>
          <div className="flex-1 w-full">
            <HeroPreview />
          </div>
        </section>

        <section id="templates" className="space-y-6">
          <div className="space-y-1">
            <h2 className="text-3xl font-semibold">Real Resumes Built with Our Tools</h2>
            <p className="text-base text-slate-600">
              Clean layouts to start free, with premium options only when needed.
            </p>
          </div>
          <div className="overflow-x-auto pb-4">
            <div className="flex gap-4 min-w-full">
              {templates.map((template) => (
                <div
                  key={template.label}
                  className="min-w-[220px] rounded-2xl border border-slate-100 bg-white p-4 shadow-sm transition hover:-translate-y-1 hover:border-teal-500"
                >
                  <div className="h-40 rounded-xl bg-gradient-to-br from-slate-50 to-slate-100 border border-slate-200 mb-4" />
                  <p className="text-sm font-semibold text-slate-800">{template.label}</p>
                  <span className="text-xs font-medium text-[#0D9488]">{template.badge}</span>
                </div>
              ))}
            </div>
          </div>
          <div className="flex items-center justify-between flex-wrap gap-4">
            <p className="text-sm text-slate-600">
              Start with basic templates free, or unlock premium designs in Pro.
            </p>
            <Link
              href="/app"
              className="inline-flex justify-center rounded-full border border-slate-300 px-6 py-2 text-sm font-semibold text-slate-700 hover:border-[#0D9488]"
            >
              Start from a template
            </Link>
          </div>
        </section>

        <section className="space-y-8 text-center">
          <div className="space-y-2">
            <h2 className="text-3xl font-bold">Built to Start Free and Grow With You</h2>
            <p className="text-base text-slate-600 max-w-3xl mx-auto">
              Simple features that work on the free plan, with clear upgrades when you need more.
            </p>
          </div>
          <div className="grid gap-6 sm:grid-cols-2">
            {features.map((feature) => (
              <div
                key={feature.title}
                className="rounded-2xl border border-slate-100 bg-white p-6 text-left shadow-sm"
              >
                <div className="text-sm font-semibold text-teal-600">{feature.title}</div>
                <ul className="mt-4 text-sm text-slate-600 space-y-2 list-disc list-inside">
                  {feature.bullets.map((item) => (
                    <li key={item}>{item}</li>
                  ))}
                </ul>
              </div>
            ))}
          </div>
          <Link
            href="/app"
            className="inline-flex justify-center rounded-full bg-[#1E3A8A] text-white px-10 py-3 text-base font-semibold shadow hover:bg-[#182f6c]"
          >
            Build Your First Resume Free
          </Link>
        </section>

        <section className="space-y-6">
          <div className="text-center space-y-2">
            <h2 className="text-3xl font-semibold">Join Users Who Built Free and Upgraded Fairly</h2>
            <p className="text-base text-slate-600">
              Most start on Free Forever, then unlock Lifetime Pro or Plus only when it helps.
            </p>
          </div>
          <div className="grid gap-6 md:grid-cols-3">
            {testimonials.map((testimonial) => (
              <div
                key={testimonial.name}
                className="rounded-2xl border border-slate-100 bg-white p-6 shadow-sm"
              >
                <div className="flex items-center gap-3 mb-4">
                  <div className="h-10 w-10 rounded-full bg-[#1E3A8A] text-white flex items-center justify-center text-sm font-semibold">
                    {testimonial.name
                      .split(" ")
                      .map((n) => n[0])
                      .join("")}
                  </div>
                  <div>
                    <p className="font-semibold text-slate-800">{testimonial.name}</p>
                    <p className="text-xs text-slate-500">{testimonial.role}</p>
                  </div>
                </div>
                <p className="text-sm text-slate-600 italic">“{testimonial.text}”</p>
                <div className="mt-4 text-amber-400">★★★★★</div>
              </div>
            ))}
          </div>
          <p className="text-center text-xs text-slate-500">
            No hidden fees · Clear upgrades · Designed for job seekers, not just pretty PDFs.
          </p>
        </section>

        <section
          id="pricing"
          aria-labelledby="pricing-heading"
          className="py-24 bg-slate-950"
        >
          <div className="mx-auto max-w-5xl px-4 sm:px-6 lg:px-8">
            <div className="text-center">
              <h2
                id="pricing-heading"
                className="text-3xl font-semibold tracking-tight text-white sm:text-4xl"
              >
                Simple, honest pricing
              </h2>
              <p className="mt-3 text-base text-slate-300">
                Start free, then only pay if ResumeSignal is clearly working for you.
              </p>
            </div>

            <div className="mt-12 grid gap-6 md:grid-cols-2">
              {/* Free Plan */}
              <div className="rounded-2xl border border-slate-800 bg-slate-900/60 p-6 shadow-sm">
                <h3 className="text-sm font-semibold text-slate-100">Free Plan</h3>
                <p className="mt-2 text-3xl font-semibold text-white">$0</p>
                <p className="mt-1 text-sm text-slate-300">No credit card required.</p>
                <ul className="mt-4 space-y-2 text-sm text-slate-200">
                  <li>• 5 AI Runs per day</li>
                  <li>• 5 watermark-free downloads per month</li>
                  <li>• Watermarked preview downloads after that</li>
                </ul>
                <Link
                  href="/app"
                  className="mt-6 inline-flex w-full items-center justify-center rounded-xl border border-slate-600 px-4 py-2.5 text-sm font-medium text-white hover:bg-slate-800"
                >
                  Start free
                </Link>
              </div>

              {/* Unlimited Plan */}
              <div className="rounded-2xl border border-sky-500/60 bg-slate-900 p-6 shadow-lg shadow-sky-500/25">
                <h3 className="text-xs font-semibold uppercase tracking-wide text-sky-400">
                  Unlimited Plan
                </h3>
                <p className="mt-2 text-3xl font-semibold text-white">
                  $4.99{" "}
                  <span className="text-base font-normal text-slate-300">
                    /month
                  </span>
                </p>
                <p className="mt-1 text-sm text-slate-300">
                  For active job searches or multiple roles.
                </p>
                <ul className="mt-4 space-y-2 text-sm text-slate-200">
                  <li>• Unlimited AI Runs while active</li>
                  <li>• Unlimited watermark-free downloads across all resumes</li>
                  <li>• Includes everything in the Free Plan</li>
                  <li>• Cancel anytime — no hidden fees</li>
                </ul>
                <Link
                  href="/app?upgrade=unlimited"
                  className="mt-6 inline-flex w-full items-center justify-center rounded-xl bg-sky-500 px-4 py-2.5 text-sm font-medium text-slate-950 hover:bg-sky-400"
                >
                  Go Unlimited
                </Link>
              </div>
            </div>

            {/* Pro Plan (coming soon) */}
            <div className="mt-10 rounded-2xl border border-dashed border-slate-700 bg-slate-900/40 p-4 text-sm text-slate-300">
              <p className="font-medium text-slate-100">
                Pro Plan — $9.99 lifetime (coming soon)
              </p>
              <p className="mt-1">
                One-time lifetime access with advanced tools for power users. We&apos;re
                holding this back until the core experience is perfect.
              </p>
            </div>
          </div>
        </section>

        <section className="text-center space-y-6 bg-slate-50 rounded-3xl p-10 border border-slate-200">
          <h2 className="text-3xl font-semibold">Stop Getting Auto-Rejected. Beat the ATS.</h2>
          <Link
            href="/app"
            className="inline-flex justify-center rounded-full bg-[#1E3A8A] text-white px-10 py-3 text-base font-semibold hover:bg-[#182f6c]"
          >
            Try It Free
          </Link>
        </section>
      </main>

      <footer className="border-t border-slate-200 bg-white">
        <div className="max-w-6xl mx-auto px-4 sm:px-6 lg:px-8 py-6 flex flex-col md:flex-row items-center justify-between text-sm text-slate-600 gap-4">
          <div className="flex items-center gap-6">
            <span className="text-base font-semibold text-slate-900">ResumeSignal</span>
            <div className="flex items-center gap-4 text-sm">
              <Link href="#templates" className="hover:text-[#0D9488]">
                Templates
              </Link>
              <Link href="/app" className="hover:text-[#0D9488]">
                App
              </Link>
              <Link href="#pricing" className="hover:text-[#0D9488]">
                Pricing
              </Link>
            </div>
          </div>
          <div className="text-xs text-slate-500">
            © {new Date().getFullYear()} ResumeSignal — Made for job seekers, not just pretty PDFs.
          </div>
        </div>
      </footer>

      <div className="fixed bottom-0 inset-x-0 bg-white/95 backdrop-blur border-t border-slate-200">
        <div className="max-w-6xl mx-auto px-4 sm:px-6 lg:px-8 py-4 flex flex-col sm:flex-row items-center justify-between gap-4 text-sm">
          <p className="text-slate-700 text-center sm:text-left">
            Ready to build? Start free with 5 clean, no-watermark PDFs every month.
          </p>
          <Link
            href="/app"
            className="inline-flex justify-center rounded-full bg-[#0D9488] text-white px-6 py-2 text-sm font-semibold hover:bg-[#0b8077]"
          >
            Create My Resume Free
          </Link>
        </div>
      </div>
    </div>
  );
}
