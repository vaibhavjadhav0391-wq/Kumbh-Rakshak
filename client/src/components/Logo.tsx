import { cn } from "@/lib/utils";

interface LogoProps {
  className?: string;
}

/**
 * Renders the Kumbh Rakshak emblem logo from the static SVG asset.
 */
export function Logo({ className }: LogoProps) {
  return (
    <img
      src="/logo.svg"
      alt="Kumbh Rakshak Logo"
      className={cn("object-contain select-none", className)}
    />
  );
}
