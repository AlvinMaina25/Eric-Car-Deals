import { Link, createFileRoute } from "@tanstack/react-router";
import { useState } from "react";

import { PageIntro, PublicLayout } from "@/components/layout/PublicLayout";
import {
  DEFAULT_DEPOSIT_PCT,
  DEFAULT_MONTHLY_INTEREST_PCT,
  formatPrice,
  monthlyPayment,
  totalInterest,
} from "@/lib/format";
import { brand, pageMeta, canonicalLinks } from "@/config/brand";

export const Route = createFileRoute("/financing")({
  head: () => ({
    meta: pageMeta({
      title: `Car financing estimates in Nairobi — ${brand.name}`,
      description: `Estimate monthly payments in KES for a car from ${brand.name} in ${brand.address.city}. Contact us for actual financing options.`,
      path: "/financing",
    }),
    links: canonicalLinks("/financing"),
  }),
  component: Financing,
});

// TODO(client): replace these steps with the dealership's real financing process
// and any partner banks / SACCOs once confirmed.
const steps = [
  {
    title: "Pick the car",
    body: "Browse the listings and choose the car you are interested in.",
  },
  {
    title: "Estimate the payment",
    body: "Use the calculator to see what different deposits and terms could look like.",
  },
  {
    title: "Talk to us",
    body: "Call, WhatsApp or visit us to ask about your financing options.",
  },
];

function Financing() {
  const [price, setPrice] = useState(9000000);
  const [months, setMonths] = useState(48);
  const [downPct, setDownPct] = useState(DEFAULT_DEPOSIT_PCT);

  const payment = monthlyPayment(price, months, downPct / 100, DEFAULT_MONTHLY_INTEREST_PCT / 100);
  const interest = totalInterest(price, months, downPct / 100, DEFAULT_MONTHLY_INTEREST_PCT / 100);
  const totalRepayable = price + interest;

  return (
    <PublicLayout>
      <PageIntro
        eyebrow="Payment estimator"
        title={
          <>
            Financing that reads
            <br />
            <span className="bg-gradient-to-r from-accent to-glow bg-clip-text text-transparent">
              before you call.
            </span>
          </>
        }
        lead="Estimate a monthly payment for any price and deposit. This is a guide only; contact us for actual financing options."
      />

      <div className="mx-auto grid max-w-7xl gap-8 px-6 pb-12 lg:grid-cols-[minmax(0,1fr)_360px]">
        <div className="glass rounded-3xl p-6">
          <h2 className="font-heading text-lg font-semibold">Payment calculator</h2>

          <div className="mt-7 space-y-8">
            <div>
              <div className="flex items-center justify-between">
                <span className="label-xs">Vehicle price</span>
                <span className="font-heading text-sm font-semibold text-accent">
                  {formatPrice(price)}
                </span>
              </div>
              <input
                type="range"
                min={0}
                max={30000000}
                step={10000}
                value={price}
                onChange={(e) => setPrice(Number(e.target.value))}
                aria-label="Vehicle price"
                className="mt-3 w-full accent-accent"
              />
              <input
                type="text"
                inputMode="numeric"
                aria-label="Type an exact vehicle price in KES"
                placeholder="Or type an exact price"
                className="field mt-3"
                value={price ? String(price) : ""}
                onChange={(e) => {
                  const digits = e.target.value.replace(/[^0-9]/g, "");
                  setPrice(digits === "" ? 0 : Math.min(Number(digits), 1_000_000_000));
                }}
              />
            </div>

            <div>
              <div className="flex items-center justify-between">
                <span className="label-xs">Deposit</span>
                <span className="font-heading text-sm font-semibold text-accent">
                  {downPct}% · {formatPrice((price * downPct) / 100)}
                </span>
              </div>
              <input
                type="range"
                min={DEFAULT_DEPOSIT_PCT}
                max={50}
                step={1}
                value={downPct}
                onChange={(e) => setDownPct(Number(e.target.value))}
                aria-label="Deposit percentage"
                className="mt-3 w-full accent-accent"
              />
            </div>

            <div>
              <span className="label-xs mb-2">Term</span>
              <div className="flex flex-wrap gap-2">
                {[12, 24, 36, 48].map((m) => (
                  <button
                    key={m}
                    type="button"
                    onClick={() => setMonths(m)}
                    aria-pressed={months === m}
                    className={`rounded-full px-4 py-2 text-xs font-semibold transition ${
                      months === m
                        ? "bg-accent text-accent-foreground"
                        : "bg-white/5 text-mist ring-1 ring-white/10 hover:text-foreground"
                    }`}
                  >
                    {m} months
                  </button>
                ))}
              </div>
            </div>
          </div>

          <div className="mt-8 flex flex-wrap items-end justify-between gap-4 border-t border-border pt-6">
            <div>
              <div className="label-xs">Estimated monthly payment</div>
              <div className="mt-2 font-heading text-4xl font-bold">{formatPrice(payment)}</div>
              <p className="mt-2 text-sm text-mist">
                Total interest {formatPrice(interest)} · Total repayable (incl. deposit){" "}
                {formatPrice(totalRepayable)}
              </p>
              <p className="mt-2 text-xs text-mist">
                Based on a minimum {DEFAULT_DEPOSIT_PCT}% deposit and {DEFAULT_MONTHLY_INTEREST_PCT}
                % flat interest per month. Estimate only, not an offer of finance. Actual terms may
                differ.
              </p>
            </div>
            <Link to="/contact" className="btn-accent">
              Ask about financing
            </Link>
          </div>
        </div>

        <aside className="glass h-fit rounded-3xl p-6">
          <h2 className="font-heading text-lg font-semibold">How it works</h2>
          <ol className="mt-5 space-y-6">
            {steps.map((step, index) => (
              <li key={step.title} className="flex gap-3">
                <span className="grid size-7 shrink-0 place-items-center rounded-full bg-accent/15 font-heading text-xs font-bold text-accent">
                  {index + 1}
                </span>
                <div>
                  <h3 className="font-heading text-sm font-semibold">{step.title}</h3>
                  <p className="mt-1 text-sm leading-relaxed text-mist">{step.body}</p>
                </div>
              </li>
            ))}
          </ol>
        </aside>
      </div>
    </PublicLayout>
  );
}
