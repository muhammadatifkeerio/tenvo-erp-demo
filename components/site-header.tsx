"use client"

import { CalendarBlankIcon, MagnifyingGlassIcon, PlusIcon } from "@phosphor-icons/react"
import { usePathname } from "next/navigation"
import Link from "next/link"
import { modules, modulePath } from "@/lib/erp-navigation"
import { Input } from "@/components/ui/input"
import { SidebarTrigger } from "@/components/ui/sidebar"
import { ModeToggle } from "@/components/theme/mode-toggle"
import { BrandLockup } from "@/components/brand-lockup"
import { WorkspaceSearch } from "@/components/workspace-search"
import { WorkspaceAlerts } from "@/components/workspace-alerts"

export function SiteHeader({ query, onQueryChange, period }: {
  query?: string
  onQueryChange?: (value: string) => void
  period?: string
}) {
  const pathname = usePathname()
  const currentModule = modules.find((item) => pathname.startsWith(modulePath(item.id)))
  const currentPage = currentModule?.pages.find((page) => pathname === modulePath(currentModule.id, page))
  return (
    <header className="sticky top-0 z-20 flex min-h-16 flex-wrap items-center gap-x-3 gap-y-2 border-b border-sidebar-border bg-sidebar px-4 py-2 text-sidebar-foreground md:flex-nowrap md:gap-x-4 md:px-6">
      <SidebarTrigger className="size-9 shrink-0 text-sidebar-foreground hover:bg-sidebar-accent hover:text-sidebar-accent-foreground dark:hover:bg-sidebar-accent dark:hover:text-sidebar-accent-foreground" />
      <Link href="/dashboard" className="mr-auto md:hidden" aria-label="Tenvo ERP dashboard">
        <BrandLockup compact className="[&_.tenvo-mark]:text-sidebar-primary" />
      </Link>
      <nav aria-label="Breadcrumb" className="hidden items-center gap-2 text-sm xl:flex">
        <Link href="/dashboard" className="text-sidebar-foreground/75 hover:text-sidebar-accent-foreground">Clearflow</Link>
        <span aria-hidden className="text-sidebar-foreground/75">/</span>
        {currentPage && currentModule ? <>
          <Link href={modulePath(currentModule.id)} className="text-sidebar-foreground/75 hover:text-sidebar-accent-foreground">{currentModule.title}</Link>
          <span aria-hidden className="text-sidebar-foreground/75">/</span>
          <span aria-current="page" className="font-medium">{currentPage}</span>
        </> : <span aria-current="page" className="font-medium">{currentModule?.title ?? "Dashboard"}</span>}
      </nav>
      {onQueryChange && (
        <div className="relative order-3 w-full min-w-0 md:order-none md:ml-auto md:max-w-xs">
          <MagnifyingGlassIcon className="absolute left-3 top-1/2 size-4 -translate-y-1/2 text-sidebar-foreground/75" />
          <Input aria-label="Search job, GD or client" placeholder="Search Job / GD / Client" value={query ?? ""}
            onChange={(event) => onQueryChange(event.target.value)}
            onKeyDown={(event) => { if (event.key === "Enter") document.getElementById("consignments")?.scrollIntoView() }}
            className="h-9 border-sidebar-border bg-sidebar-accent pl-9 text-sidebar-foreground placeholder:text-sidebar-foreground/75 focus-visible:border-sidebar-ring focus-visible:ring-sidebar-ring/30" />
        </div>
      )}
      {period && <span className="hidden h-9 shrink-0 items-center gap-2 rounded-md border border-sidebar-border px-3 text-xs whitespace-nowrap text-sidebar-foreground/85 xl:flex"><CalendarBlankIcon className="size-4" />{period}</span>}
      <div className={"flex items-center gap-1 " + (onQueryChange ? "ml-auto md:ml-0" : "ml-auto")}>
        <Link href={modulePath("operations", "New Job / BL")} aria-label="Create job" title="Create job"
          className="flex size-9 items-center justify-center rounded-lg hover:bg-sidebar-accent focus-visible:outline-2 focus-visible:outline-sidebar-ring"><PlusIcon className="size-4" /></Link>
        <WorkspaceSearch /><WorkspaceAlerts /><ModeToggle className="border-sidebar-border bg-sidebar text-sidebar-foreground hover:bg-sidebar-accent hover:text-sidebar-accent-foreground aria-expanded:bg-sidebar-accent aria-expanded:text-sidebar-accent-foreground dark:bg-sidebar dark:hover:bg-sidebar-accent" />
      </div>
    </header>
  )
}
