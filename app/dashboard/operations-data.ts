// Sample values transcribed from the supplied dashboard reference.
export const operations = {
  metrics: [
    { label: "Active Jobs", value: 128, change: "+8%" },
    { label: "Pending GDs", value: 24, change: "+5%" },
    { label: "Client Advances", value: "PKR 8.45M", change: "+12%" },
    { label: "Reimbursable Receivables", value: "PKR 3.12M", change: "+6%" },
    { label: "Service Revenue MTD", value: "PKR 1.86M", change: "+10%" },
    { label: "Vendor Payables", value: "PKR 2.40M", change: "+4%" },
  ],
  trend: [
    { month: "Jul 2026", jobs: 90, revenue: 1.12 },
    { month: "Aug 2026", jobs: 102, revenue: 1.23 },
    { month: "Sep 2026", jobs: 118, revenue: 1.45 },
    { month: "Oct 2026", jobs: 121, revenue: 1.52 },
    { month: "Nov 2026", jobs: 130, revenue: 1.70 },
    { month: "Dec 2026", jobs: 128, revenue: 1.86 },
  ],
  statuses: [
    { name: "In Progress", count: 48 },
    { name: "Customs Exam", count: 32 },
    { name: "Awaiting Documents", count: 28 },
    { name: "Delivered", count: 20 },
  ],
  actions: [
    { title: "Upload GD documents", detail: "24 Pending" },
    { title: "Settle Wharf Clerk Advance", detail: "PKR 240,000" },
    { title: "Follow up Security Deposit", detail: "3 Cases" },
  ],
  consignments: [
    { job: "JOB-260184", client: "Al Noor Traders", gd: "GD-IMP-58421", port: "QICT", status: "In Clearance", fee: "PKR 45,000" },
    { job: "JOB-260183", client: "Horizon Imports", gd: "GD-EXP-21908", port: "SAPT", status: "Documents Pending", fee: "PKR 32,500" },
    { job: "JOB-260182", client: "Prime Logistics", gd: "GD-IMP-58390", port: "KPT", status: "Delivered", fee: "PKR 55,000" },
  ],
  ports: [
    { name: "KPT", jobs: 42 },
    { name: "QICT", jobs: 36 },
    { name: "SAPT", jobs: 28 },
    { name: "PICT", jobs: 22 },
  ],
  period: "01 Dec 2026 – 31 Dec 2026",
} as const
