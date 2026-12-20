// Navigation follows the module map in the supplied ERP reference.
export const modules = [
  { id: "operations", title: "Operations", subtitle: "Consignments", pages: ["New Job / BL", "Job Tracking", "Customs Clearance", "Shipment Status", "Port Operations", "Shipping Lines"] },
  { id: "documentation", title: "Documentation", subtitle: "GD / PSW", pages: ["GD Filing", "WeBOC / PSW", "Documents", "Approvals", "Print Forms", "History"] },
  { id: "clients", title: "Clients & Business", pages: ["Clients", "Client Advances", "Invoices", "Receipts", "Credit Control", "Client Ledger"] },
  { id: "expenses", title: "Expenses", subtitle: "Reimbursable", pages: ["Port & DO Charges", "Customs Duty", "Transport & Cartage", "Wharf Expenses", "Demurrage", "Adjustments"] },
  { id: "finance", title: "Finance & Accounts", pages: ["Chart of Accounts", "Journal Entries", "Bank Reconciliation", "Financial Reports", "General Ledger", "Trial Balance", "Profit & Loss", "Balance Sheet", "Cash Movement"] },
  { id: "payables", title: "Payables & Vendors", pages: ["Vendors", "Bills", "Payments", "Aging Report", "Tax Payable", "Supplier Ledger"] },
  { id: "tax", title: "Tax & Compliance", pages: ["Sales Tax (SRB/PRA)", "Income Tax / WHT", "FBR Returns", "Tax Reports", "Compliance Alerts", "e-Filing Support"] },
  { id: "settings", title: "Settings & Masters", pages: ["Company Profile", "Users & Roles", "Account Series", "Business Rules", "Templates", "System Settings"] },
  { id: "assets", title: "Assets & Fixed Assets", subtitle: "1000 – 1999", pages: ["Cash & Bank", "Receivables", "Fixed Assets", "Security Deposits"] },
  { id: "liabilities", title: "Liabilities & Equity", subtitle: "2000 – 3999", pages: ["Payables", "Client Advances", "Taxes Payable", "Owner’s Equity"] },
  { id: "revenue", title: "Revenue", subtitle: "4000 – 4999", pages: ["Agency Commission", "Documentation Fees", "Transportation Income", "Freight Commission"] },
  { id: "direct-costs", title: "Direct Costs", subtitle: "5000 – 5999", pages: ["Port Handling", "Wharf & Examination", "Cartage & Transport", "Demurrage"] },
  { id: "operating-expenses", title: "Operating Expenses", subtitle: "6000 – 6999", pages: ["Salaries & Wages", "Rent & Utilities", "Office Expenses", "Bank Charges"] },
  { id: "reports", title: "Reports & Analytics", pages: ["Management Reports", "Job Profitability", "Aging Analysis", "Tax Reports", "Custom Reports"] },
] as const

export function pageSlug(name: string) {
  return name.toLowerCase().replace(/[^a-z0-9]+/g, "-").replace(/^-|-$/g, "")
}

export function modulePath(id: string, page?: string) {
  return "/modules/" + id + (page ? "/" + pageSlug(page) : "")
}
