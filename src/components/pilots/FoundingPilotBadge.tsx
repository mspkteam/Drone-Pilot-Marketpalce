import { cn } from "@/lib/utils";

const FOUNDING_PILOT_BADGE_SRC = "/badges/founding-pilot.png";

type FoundingPilotBadgeProps = {
  className?: string;
  /** Visual size; image already includes eagle + FOUNDING PILOT wordmark. */
  size?: "sm" | "md" | "lg";
};

const SIZE_CLASS = {
  sm: "h-14 w-auto",
  md: "h-20 w-auto",
  lg: "h-28 w-auto",
} as const;

/**
 * Admin-assigned Founding Pilot recognition mark for public profiles.
 */
export function FoundingPilotBadge({
  className,
  size = "md",
}: FoundingPilotBadgeProps) {
  return (
    // eslint-disable-next-line @next/next/no-img-element
    <img
      src={FOUNDING_PILOT_BADGE_SRC}
      alt="Founding Pilot"
      className={cn(
        "block max-w-full object-contain",
        SIZE_CLASS[size],
        className,
      )}
    />
  );
}
