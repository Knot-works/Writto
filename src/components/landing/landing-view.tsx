import { Link } from "react-router-dom";
import { SiteFooter, SiteHeader, primaryButton } from "@/components/site/site-chrome";
import { CorrectionPreview } from "./correction-preview";
import type { LandingCopy } from "./landing-copy";

const split = "lg:grid-cols-[minmax(0,5fr)_minmax(0,6fr)] lg:gap-16";

export function LandingView({ copy }: { copy: LandingCopy }) {
  return (
    <div lang={copy.lang} className="site min-h-screen bg-background">
      <SiteHeader lang={copy.lang} />

      <main>
        <section
          className={`mx-auto grid max-w-6xl items-center gap-12 px-4 pb-20 pt-12 sm:px-6 sm:pt-16 lg:pb-28 lg:pt-20 ${split}`}
        >
          <div>
            <h1 className="font-serif text-[2.25rem] leading-[1.3] sm:text-5xl sm:leading-[1.25] lg:text-[clamp(2.75rem,4.2vw,3.5rem)]">
              {copy.hero.title.map((line) => (
                <span key={line} className="block">
                  {line}
                </span>
              ))}
            </h1>
            <p className="mt-6 max-w-[34rem] text-[1.0625rem] leading-[1.85] text-muted-foreground">
              {copy.hero.lead}
            </p>
            <div className="mt-8 flex flex-col items-start gap-3">
              <Link to="/login" className={`${primaryButton} h-12 px-7 text-base`}>
                {copy.hero.cta}
              </Link>
              <p className="text-sm text-muted-foreground">{copy.hero.note}</p>
            </div>
          </div>

          <CorrectionPreview copy={copy.preview} />
        </section>

        <section className="border-t border-border">
          <div className={`mx-auto grid max-w-6xl gap-10 px-4 py-20 sm:px-6 lg:py-28 ${split}`}>
            <h2 className="font-serif text-3xl leading-tight sm:text-4xl lg:sticky lg:top-24 lg:self-start">
              {copy.features.title}
            </h2>
            <dl className="grid gap-x-10 sm:grid-cols-2">
              {copy.features.items.map((item) => (
                <div key={item.title} className="border-t border-border py-6">
                  <dt className="font-semibold">{item.title}</dt>
                  <dd className="mt-2 text-[15px] leading-[1.85] text-muted-foreground">{item.text}</dd>
                </div>
              ))}
            </dl>
          </div>
        </section>

        <section className="border-t border-border">
          <div className="mx-auto max-w-6xl px-4 py-20 sm:px-6 lg:py-28">
            <h2 className="font-serif text-3xl leading-tight sm:text-4xl">{copy.steps.title}</h2>
            <ol className="mt-10 grid gap-10 sm:grid-cols-3 sm:gap-8 lg:mt-14 lg:gap-12">
              {copy.steps.items.map((step, i) => (
                <li key={step.title} className="border-t border-foreground pt-5">
                  <p className="flex items-baseline gap-3">
                    <span className="text-sm tabular-nums text-muted-foreground">{i + 1}</span>
                    <span className="font-serif text-2xl">{step.title}</span>
                  </p>
                  <p className="mt-3 text-[15px] leading-[1.85] text-muted-foreground">{step.text}</p>
                </li>
              ))}
            </ol>
          </div>
        </section>

        <section className="border-t border-border bg-card">
          <div className="mx-auto flex max-w-6xl flex-col gap-8 px-4 py-20 sm:px-6 lg:flex-row lg:items-end lg:justify-between lg:py-24">
            <div>
              <h2 className="font-serif text-3xl leading-tight sm:text-[2.75rem]">{copy.cta.title}</h2>
              <p className="mt-4 text-muted-foreground">{copy.cta.text}</p>
            </div>
            <div className="flex flex-col items-start gap-3 lg:items-end">
              <Link to="/login" className={`${primaryButton} h-12 px-7 text-base`}>
                {copy.cta.button}
              </Link>
              <p className="text-sm text-muted-foreground">{copy.cta.note}</p>
            </div>
          </div>
        </section>
      </main>

      <SiteFooter lang={copy.lang} />
    </div>
  );
}
