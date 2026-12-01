import { cn } from "@/lib/utils";

type PlaceholderCardProps = {
  title: string;
  description: string;
  moduleId?: string;
  className?: string;
};

export function PlaceholderCard({
  title,
  description,
  moduleId,
  className,
}: PlaceholderCardProps) {
  return (
    <div className={cn("dashboard-card border-dashed p-8 text-center", className)}>
      <h2 className="text-lg font-medium">{title}</h2>
      <p className="mx-auto mt-2 max-w-md text-sm text-muted-foreground">
        {description}
      </p>
      {moduleId ? (
        <p className="mt-4 text-xs text-muted-foreground">
          Module {moduleId} — coming in a future sprint
        </p>
      ) : null}
    </div>
  );
}
