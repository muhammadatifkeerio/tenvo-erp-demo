"use client"

import { useState } from "react"
import {
  SidebarGroup, SidebarGroupLabel, SidebarMenu, SidebarMenuButton, SidebarMenuItem, useSidebar,
} from "@/components/ui/sidebar"

export function NavMain({ items }: { items: { title: string; url: string; icon: React.ReactNode }[] }) {
  const [active, setActive] = useState(items[0]?.url)
  const { isMobile, setOpenMobile } = useSidebar()

  return (
    <SidebarGroup>
      <SidebarGroupLabel className="text-sidebar-foreground/65">Workspace</SidebarGroupLabel>
      <SidebarMenu className="gap-1">
        {items.map((item) => (
          <SidebarMenuItem key={item.title}>
            <SidebarMenuButton
              render={<a href={item.url} />}
              isActive={active === item.url}
              aria-current={active === item.url ? "location" : undefined}
              onClick={() => {
                setActive(item.url)
                if (isMobile) setOpenMobile(false)
              }}
              className="h-10 rounded-lg text-sidebar-foreground/85 data-active:bg-sidebar-primary data-active:text-sidebar-primary-foreground"
            >
              {item.icon}
              <span>{item.title}</span>
            </SidebarMenuButton>
          </SidebarMenuItem>
        ))}
      </SidebarMenu>
    </SidebarGroup>
  )
}
