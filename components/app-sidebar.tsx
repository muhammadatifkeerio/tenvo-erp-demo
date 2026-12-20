"use client"

import Link from "next/link"
import { usePathname } from "next/navigation"
import {
  HouseIcon, BoatIcon, FileTextIcon, UsersIcon, ReceiptIcon, ChartBarIcon, HandshakeIcon,
  ScalesIcon, GearIcon, CubeIcon, BankIcon, CoinsIcon, CalculatorIcon, WalletIcon,
  ChartLineIcon, CaretDownIcon,
} from "@phosphor-icons/react"
import { modules, modulePath } from "@/lib/erp-navigation"
import { BrandLockup } from "@/components/brand-lockup"
import {
  Sidebar, SidebarHeader, SidebarContent, SidebarGroup, SidebarGroupLabel, SidebarMenu, SidebarMenuItem,
  SidebarMenuButton, SidebarMenuSub, SidebarMenuSubItem, SidebarMenuSubButton, useSidebar,
} from "@/components/ui/sidebar"

const icons = [BoatIcon, FileTextIcon, UsersIcon, ReceiptIcon, ChartBarIcon, HandshakeIcon,
  ScalesIcon, GearIcon, CubeIcon, BankIcon, CoinsIcon, CalculatorIcon, WalletIcon, ChartLineIcon]

export function AppSidebar() {
  const pathname = usePathname()
  const { isMobile, setOpenMobile } = useSidebar()
  const close = () => { if (isMobile) setOpenMobile(false) }
  const dashboardActive = pathname === "/" || pathname === "/dashboard"
  return (
    <Sidebar>
      <SidebarHeader className="border-b border-sidebar-border px-4 py-3">
        <Link href="/dashboard" onClick={close} className="flex min-h-12 items-center rounded-lg focus-visible:outline-2 focus-visible:outline-offset-2">
          <BrandLockup subtitle="Customs clearance and freight forwarding" className="[&_.tenvo-mark]:text-sidebar-primary" />
        </Link>
      </SidebarHeader>
      <SidebarContent>
        <SidebarGroup className="gap-2 px-3 py-4">
          <SidebarGroupLabel className="px-3 text-sidebar-foreground/65">Clearflow workspace</SidebarGroupLabel>
          <SidebarMenu className="gap-1.5">
            <SidebarMenuItem>
              <SidebarMenuButton className="h-11 gap-3 px-3 data-active:bg-sidebar-accent data-active:text-sidebar-accent-foreground data-active:shadow-[inset_0_0_0_1px_var(--sidebar-border)]" isActive={dashboardActive} render={<Link href="/dashboard" />} onClick={close}>
                <HouseIcon className="text-sidebar-primary" /><span>Dashboard</span>
              </SidebarMenuButton>
            </SidebarMenuItem>
            {modules.map((module, index) => {
              const Icon = icons[index] ?? CubeIcon
              const active = pathname.startsWith(modulePath(module.id))
              return (
                <SidebarMenuItem key={module.id}>
                  <details className="group/details" open={active || undefined}>
                    <summary className="flex min-h-11 cursor-pointer list-none items-center gap-3 rounded-lg px-3 text-sm outline-none hover:bg-sidebar-accent hover:text-sidebar-accent-foreground focus-visible:ring-2 focus-visible:ring-sidebar-ring [&::-webkit-details-marker]:hidden">
                      <Icon className="size-4 shrink-0" />
                      <span className="min-w-0 flex-1">{module.title}</span>
                      <CaretDownIcon className="size-3.5 shrink-0 text-sidebar-foreground/65 transition-transform group-open/details:rotate-180 motion-reduce:transition-none" />
                    </summary>
                    <SidebarMenuSub className="my-1 gap-1">
                      <SidebarMenuSubItem>
                        <SidebarMenuSubButton render={<Link href={modulePath(module.id)} />} isActive={pathname === modulePath(module.id)} onClick={close}>
                          <span>Module overview</span>
                        </SidebarMenuSubButton>
                      </SidebarMenuSubItem>
                      {module.pages.map((page) => (
                        <SidebarMenuSubItem key={page}>
                          <SidebarMenuSubButton render={<Link href={modulePath(module.id, page)} />} isActive={pathname === modulePath(module.id, page)} onClick={close}>
                            <span>{page}</span>
                          </SidebarMenuSubButton>
                        </SidebarMenuSubItem>
                      ))}
                    </SidebarMenuSub>
                  </details>
                </SidebarMenuItem>
              )
            })}
          </SidebarMenu>
        </SidebarGroup>
      </SidebarContent>
    </Sidebar>
  )
}
