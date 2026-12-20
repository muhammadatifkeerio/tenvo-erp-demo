"use client"

import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select"

export function ChartSelect({ label, value, options, onChange }: { label: string; value: string; options: Array<{ value: string; label: string }>; onChange: (value: string) => void }) {
  return <Select value={value} onValueChange={(next) => { if (next !== null) onChange(next) }}>
    <SelectTrigger aria-label={label} className="h-9 min-w-24 rounded-lg border-border bg-background px-3">
      <SelectValue />
    </SelectTrigger>
    <SelectContent align="end">
      {options.map((option) => <SelectItem key={option.value} value={option.value}>{option.label}</SelectItem>)}
    </SelectContent>
  </Select>
}
