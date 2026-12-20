import { type Rank, getRankColor } from "@/types";

interface RankBadgeProps {
  rank: Rank;
  size?: "sm" | "md" | "lg";
  label?: string;
}

const SIZE_CLASSES = {
  sm: "min-w-10 text-2xl",
  md: "text-3xl",
  lg: "text-[2.75rem]",
} as const;

/** A rank letter set in the serif, in ink (S in the brand green), with an optional label above. */
export function RankBadge({ rank, size = "md", label }: RankBadgeProps) {
  const letter = (
    <span className={`inline-block font-serif leading-none tabular-nums ${SIZE_CLASSES[size]} ${getRankColor(rank)}`}>
      {rank}
    </span>
  );

  if (!label) return letter;

  return (
    <div className="flex flex-col items-start gap-1.5">
      <span className="text-xs text-muted-foreground">{label}</span>
      {letter}
    </div>
  );
}
