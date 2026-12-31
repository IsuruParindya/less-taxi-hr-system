import { cn } from "@/lib/utils";
import { getInitials } from "@/lib/utils";

export function Avatar({
  firstName,
  lastName,
  color = "#0f766e",
  size = "md",
  className,
}: {
  firstName: string;
  lastName: string;
  color?: string;
  size?: "sm" | "md" | "lg";
  className?: string;
}) {
  const sizes = { sm: "h-8 w-8 text-xs", md: "h-10 w-10 text-sm", lg: "h-12 w-12 text-base" };
  return (
    <div
      className={cn("inline-flex items-center justify-center rounded-full font-semibold text-white", sizes[size], className)}
      style={{ backgroundColor: color }}
      aria-label={`${firstName} ${lastName}`}
    >
      {getInitials(firstName, lastName)}
    </div>
  );
}
