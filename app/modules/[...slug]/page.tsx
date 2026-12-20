import Link from "next/link"
import { notFound } from "next/navigation"
import { modules, modulePath, pageSlug } from "@/lib/erp-navigation"
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card"
import { Empty, EmptyHeader, EmptyTitle, EmptyDescription } from "@/components/ui/empty"
import { renderOperationsPage } from "@/app/modules/_components/operations-routes"
import { Suspense } from "react"

export function generateStaticParams() {
  return modules.flatMap((selectedModule) => [
    { slug: [selectedModule.id] },
    ...selectedModule.pages.map((page) => ({ slug: [selectedModule.id, pageSlug(page)] })),
  ])
}

export default function ModulePage({ params }: { params: Promise<{ slug: string[] }> }) {
  return <Suspense fallback={<div role="status" className="p-6 text-sm text-muted-foreground">Loading section…</div>}>
    <ModuleContent params={params} />
  </Suspense>
}

async function ModuleContent({ params }: { params: Promise<{ slug: string[] }> }) {
  const { slug } = await params
  const selectedModule = modules.find((item) => item.id === slug[0])
  if (!selectedModule || slug.length > 2) notFound()
  const page = slug[1] ? selectedModule.pages.find((name) => pageSlug(name) === slug[1]) : undefined
  if (slug[1] && !page) notFound()

  const operationsPage = renderOperationsPage(selectedModule.id, page)
  if (operationsPage) return operationsPage

  return (
    <div className="flex flex-col gap-5 p-4 md:p-6">
      <div className="flex flex-col gap-1">
        <Link href={modulePath(selectedModule.id)} className="w-fit text-sm text-muted-foreground hover:underline">{selectedModule.title}</Link>
        <h1 className="text-2xl font-semibold tracking-tight">{page ?? selectedModule.title}</h1>
        {"subtitle" in selectedModule && <p className="text-sm text-muted-foreground">{selectedModule.subtitle}</p>}
      </div>
      {page ? (
        <Card>
          <CardContent>
            <Empty>
              <EmptyHeader>
                <EmptyTitle>No records connected</EmptyTitle>
                <EmptyDescription>This workspace is ready for {page} data when a data source is connected.</EmptyDescription>
              </EmptyHeader>
            </Empty>
          </CardContent>
        </Card>
      ) : (
        <Card>
          <CardHeader><CardTitle>Module sections</CardTitle></CardHeader>
          <CardContent className="grid gap-2 sm:grid-cols-2 lg:grid-cols-3">
            {selectedModule.pages.map((name) => (
              <Link key={name} href={modulePath(selectedModule.id, name)} className="rounded-lg border p-3 text-sm font-medium hover:bg-muted">
                {name}
              </Link>
            ))}
          </CardContent>
        </Card>
      )}
    </div>
  )
}
