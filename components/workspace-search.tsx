"use client"

import { useEffect, useState } from "react"
import Link from "next/link"
import { MagnifyingGlassIcon } from "@phosphor-icons/react"
import { Button } from "@/components/ui/button"
import { Input } from "@/components/ui/input"
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogDescription } from "@/components/ui/dialog"
import { modules, modulePath } from "@/lib/erp-navigation"

const destinations = [
  { title: "Dashboard", group: "Clearflow workspace", href: "/dashboard" },
  ...modules.flatMap((module) => module.pages.map((page) => ({
    title: page, group: module.title, href: modulePath(module.id, page),
  }))),
]

export function WorkspaceSearch() {
  const [open, setOpen] = useState(false)
  const [query, setQuery] = useState("")
  useEffect(() => {
    function handleKey(event: KeyboardEvent) {
      if ((event.metaKey || event.ctrlKey) && event.key.toLowerCase() === "k") {
        event.preventDefault()
        setOpen((current) => !current)
      }
    }
    window.addEventListener("keydown", handleKey)
    return () => window.removeEventListener("keydown", handleKey)
  }, [])
  const results = destinations.filter((item) => (item.title + " " + item.group).toLowerCase().includes(query.trim().toLowerCase()))
  function changeOpen(value: boolean) { setOpen(value); if (!value) setQuery("") }
  return <>
    <Button variant="ghost" size="icon" aria-label="Search workspace" onClick={() => setOpen(true)}
      className="shrink-0 text-sidebar-foreground hover:bg-sidebar-accent hover:text-sidebar-accent-foreground"><MagnifyingGlassIcon className="size-4" /></Button>
    <Dialog open={open} onOpenChange={changeOpen}>
      <DialogContent className="max-h-[80svh] sm:max-w-lg">
        <DialogHeader><DialogTitle>Search workspace</DialogTitle><DialogDescription>Find a page or module.</DialogDescription></DialogHeader>
        <Input autoFocus placeholder="Search pages…" aria-label="Search pages" value={query} onChange={(event) => setQuery(event.target.value)} />
        <div className="max-h-[50svh] overflow-y-auto" aria-label="Matching pages">
          {results.length ? results.map((item) => <Link key={item.href} href={item.href} onClick={() => changeOpen(false)}
            className="flex items-center justify-between gap-3 rounded-lg px-3 py-2.5 text-sm hover:bg-muted focus-visible:bg-muted">
            <span className="font-medium">{item.title}</span><span className="text-xs text-muted-foreground">{item.group}</span>
          </Link>) : <p className="p-4 text-sm text-muted-foreground">No matching pages.</p>}
        </div>
      </DialogContent>
    </Dialog>
  </>
}
