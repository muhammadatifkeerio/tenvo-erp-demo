import { cn } from "@/lib/utils"

// Tenvo's mark is sourced from public/brand/mark.svg and inherits the surrounding ink.
export function BrandLockup({ className, compact = false, subtitle }: { className?: string; compact?: boolean; subtitle?: string }) {
  return (
    <span className={cn("inline-flex gap-2.5", subtitle ? "items-start" : "items-center", className)}>
      <span aria-hidden="true" className={cn("tenvo-mark shrink-0", compact ? "size-5" : "size-8", subtitle && "mt-0.5")} />
      <span className="flex min-w-0 flex-col">
        <span className={cn("font-heading font-semibold tracking-tight", compact ? "text-sm" : "text-xl leading-8")}>
          Tenvo <span className="font-medium">ERP</span>
        </span>
        {subtitle && <span className="text-xs leading-4 text-sidebar-foreground/75">{subtitle}</span>}
      </span>
    </span>
  )
}
