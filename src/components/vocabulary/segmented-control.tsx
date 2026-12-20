import { cn } from "@/lib/utils";

export interface SegmentedOption<T extends string | number> {
  value: T;
  label: React.ReactNode;
  hint?: React.ReactNode;
  disabled?: boolean;
}

/**
 * A row of mutually exclusive choices. The selected one sits on a raised surface.
 */
export function SegmentedControl<T extends string | number>({
  options,
  value,
  onChange,
  label,
  fullWidth = false,
  className,
}: {
  options: SegmentedOption<T>[];
  value: T;
  onChange: (value: T) => void;
  label: string;
  fullWidth?: boolean;
  className?: string;
}) {
  const hasHints = options.some((option) => option.hint);

  return (
    <div
      role="radiogroup"
      aria-label={label}
      className={cn(
        "gap-1 rounded-lg border border-border bg-muted/60 p-1",
        fullWidth ? "flex w-full" : "inline-flex",
        className
      )}
    >
      {options.map((option) => {
        const selected = option.value === value;
        return (
          <button
            key={String(option.value)}
            type="button"
            role="radio"
            aria-checked={selected}
            disabled={option.disabled}
            onClick={() => onChange(option.value)}
            className={cn(
              "flex min-h-9 flex-col items-center rounded-md px-2 py-1.5 text-center text-sm font-medium transition-[background-color,color,box-shadow] duration-150 ease-out sm:px-3",
              hasHints ? "justify-start pt-2" : "justify-center",
              "focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-ring",
              "disabled:cursor-not-allowed disabled:opacity-40",
              fullWidth && "flex-1",
              selected
                ? "bg-card text-foreground shadow-[0_1px_2px_rgb(0_0_0/0.06)] ring-1 ring-border"
                : "text-muted-foreground hover:text-foreground"
            )}
          >
            <span className="tabular-nums">{option.label}</span>
            {option.hint && (
              <span className="mt-0.5 text-[11px] font-normal leading-tight text-muted-foreground">{option.hint}</span>
            )}
          </button>
        );
      })}
    </div>
  );
}
