import { Card, CardContent } from "@/components/ui/card"

export function StatStrip({ items }: { items: { label: string, value: string, detail?: string }[] }) {
  return <div className="grid grid-cols-2 gap-3 lg:grid-cols-4">
    {items.map((item) => <Card key={item.label} className="gap-1 py-4">
      <CardContent className="space-y-1 px-4">
        <p className="text-sm text-muted-foreground">{item.label}</p>
        <p className="text-xl font-semibold tracking-tight tabular-nums">{item.value}</p>
        {item.detail && <p className="text-xs text-muted-foreground">{item.detail}</p>}
      </CardContent>
    </Card>)}
  </div>
}
