"use client"

import { AppSidebar } from "@/components/app-sidebar"
import { SiteHeader } from "@/components/site-header"
import { BrandLockup } from "@/components/brand-lockup"
import { SidebarInset, SidebarProvider } from "@/components/ui/sidebar"

export function AppShell({ children, query, onQueryChange, period }: {
  children: React.ReactNode
  query?: string
  onQueryChange?: (value: string) => void
  period?: string
}) {
  return (
    <SidebarProvider style={{ "--sidebar-width": "18rem", "--header-height": "4rem" } as React.CSSProperties}>
      <AppSidebar />
      <SidebarInset className="min-w-0">
        <SiteHeader query={query} onQueryChange={onQueryChange} period={period} />
        {children}
        <footer className="mt-auto flex items-center justify-between gap-3 border-t px-4 py-3 text-muted-foreground md:px-6">
          <BrandLockup compact className="[&_.tenvo-mark]:text-primary" />
          <span className="text-xs">Clearflow workspace</span>
        </footer>
      </SidebarInset>
    </SidebarProvider>
  )
}
