import { Link } from "react-router-dom";
import { useTranslation } from "react-i18next";
import { ChevronRight } from "lucide-react";
import { useTypeLabels } from "@/lib/translations";
import type { WritingMode } from "@/types";

interface ModeCategory {
  key: "personalized" | "topicBased" | "custom";
  modes: WritingMode[];
}

const CATEGORIES: ModeCategory[] = [
  { key: "personalized", modes: ["goal", "hobby"] },
  { key: "topicBased", modes: ["business", "daily", "social"] },
  { key: "custom", modes: ["expression", "custom"] },
];

export default function WriteModePage() {
  const { t } = useTranslation("app");
  const { getModeLabel } = useTypeLabels();

  return (
    <div className="mx-auto max-w-3xl">
      <header>
        <h1 className="font-serif text-3xl">{t("writing.modeSelection.title")}</h1>
        <p className="mt-2 text-muted-foreground">{t("writing.modeSelection.subtitle")}</p>
      </header>

      <div className="mt-10 space-y-10">
        {CATEGORIES.map((category) => (
          <section key={category.key} aria-labelledby={`mode-category-${category.key}`}>
            <div className="flex items-baseline gap-3">
              <h2
                id={`mode-category-${category.key}`}
                className="font-sans text-sm font-semibold tracking-normal"
              >
                {t(`writing.modeSelection.categories.${category.key}`)}
              </h2>
              <p className="text-sm text-muted-foreground">
                {t(`writing.modeSelection.categories.${category.key}Description`)}
              </p>
            </div>

            <ul className="mt-3 divide-y divide-border overflow-hidden rounded-2xl border border-border bg-card">
              {category.modes.map((mode) => (
                <li key={mode}>
                  <Link
                    to={`/write/${mode}`}
                    className="group flex items-center gap-4 px-5 py-4 transition-colors duration-150 hover:bg-muted/60 focus-visible:bg-muted/60 focus-visible:outline-none"
                  >
                    <div className="min-w-0 flex-1">
                      <p className="font-medium">
                        {getModeLabel(mode)}
                        <span className="ml-2 text-sm font-normal tabular-nums text-muted-foreground sm:hidden">
                          {t(`writing.modeSelection.modes.${mode}.wordCount`)}
                        </span>
                      </p>
                      <p className="mt-0.5 text-sm leading-relaxed text-muted-foreground">
                        {t(`writing.modeSelection.modes.${mode}.description`)}
                      </p>
                    </div>
                    <span className="hidden shrink-0 text-sm tabular-nums text-muted-foreground sm:block">
                      {t(`writing.modeSelection.modes.${mode}.wordCount`)}
                    </span>
                    <ChevronRight
                      aria-hidden="true"
                      strokeWidth={1.75}
                      className="h-4 w-4 shrink-0 text-muted-foreground transition-transform duration-150 group-hover:translate-x-0.5"
                    />
                  </Link>
                </li>
              ))}
            </ul>
          </section>
        ))}
      </div>
    </div>
  );
}
