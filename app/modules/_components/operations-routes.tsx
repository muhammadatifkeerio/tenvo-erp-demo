import { NewJobPage, JobTrackingPage } from "./job-pages"
import { AdvancesPage, BillsPage, ExpensesPage, InvoicesPage, LedgerPage, ProfitabilityPage } from "./finance-pages"
import { AccountsPage, AgingPage, ReportsPage } from "./report-pages"
import { DirectoryPage } from "./directory-pages"
import { JournalsPage, FinancialStatementPage } from "./journal-pages"
import { accountGroups } from "@/lib/operations-workspace"
import { registerDefinitions } from "@/lib/operations-registers"
import { ManagedRegisterPage } from "./managed-register-page"
import { CompanyPage, SystemSettingsPage, NumberSeriesPage, CustomReportsPage, BusinessRulesPage } from "./settings-pages"
import { HistoryPage, PrintFormsPage } from "./document-utilities"
import { ReconciliationPage } from "./reconciliation-page"
import { DocumentsPage } from "./documents-page"
import { BalanceSheetPage, GeneralLedgerPage } from "./financial-reports-page"

/** Routes consume the navigation registry's module IDs and page names. */
export function renderOperationsPage(moduleId: string, page?: string) {
  if (moduleId === "documentation" && page === "History") return <HistoryPage />
  if (moduleId === "documentation" && page === "Print Forms") return <PrintFormsPage />
  if (moduleId === "settings") {
    if (page === "Company Profile") return <CompanyPage />
    if (page === "System Settings") return <SystemSettingsPage />
    if (page === "Account Series") return <NumberSeriesPage />
    if (page === "Business Rules") return <BusinessRulesPage />
  }
  const definition = registerDefinitions.find((item) => item.moduleId === moduleId && item.page === page)
  if (definition) return <ManagedRegisterPage key={definition.key} definition={definition} />
  const accountGroup = accountGroups.find((group) => group.id === moduleId)
  if (accountGroup) return <AccountsPage groupId={accountGroup.id} accountName={page} />
  if (moduleId === "operations") {
    if (page === "New Job / BL") return <NewJobPage />
    if (!page || ["Job Tracking", "Customs Clearance", "Shipment Status", "Port Operations"].includes(page)) return <JobTrackingPage title={page} />
  }
  if (moduleId === "documentation" && (!page || ["GD Filing", "Documents", "Approvals", "WeBOC / PSW"].includes(page))) {
    return <DocumentsPage key={page} title={page ?? "Documents"} />
  }
  if (moduleId === "clients") {
    if (!page || page === "Clients") return <DirectoryPage />
    if (page === "Invoices") return <InvoicesPage />
    if (page === "Client Ledger" || page === "Receipts") return <LedgerPage receipts={page === "Receipts"} />
    if (page === "Credit Control") return <AgingPage creditControl />
    if (page === "Client Advances") return <AdvancesPage />
  }
  if (moduleId === "expenses") {
    if (!page) return <ExpensesPage />
    if (["Port & DO Charges", "Customs Duty", "Transport & Cartage", "Wharf Expenses", "Demurrage", "Adjustments"].includes(page)) return <ExpensesPage category={page} />
  }
  if (moduleId === "payables") {
    if (page === "Tax Payable") return <FinancialStatementPage tax />
    if (!page || page === "Vendors") return <DirectoryPage vendors />
    if (page === "Bills") return <BillsPage />
    if (page === "Payments" || page === "Supplier Ledger" || page === "Aging Report") return <BillsPage view={page} />
  }
  if (moduleId === "finance" && page === "Chart of Accounts") return <AccountsPage />
  if (moduleId === "finance" && page === "Journal Entries") return <JournalsPage />
  if (moduleId === "finance" && page === "General Ledger") return <GeneralLedgerPage />
  if (moduleId === "finance" && page === "Cash Movement") return <GeneralLedgerPage cash />
  if (moduleId === "finance" && page === "Balance Sheet") return <BalanceSheetPage />
  if (moduleId === "finance" && page === "Bank Reconciliation") return <ReconciliationPage />
  if (moduleId === "finance" && page === "Trial Balance") return <FinancialStatementPage />
  if (moduleId === "finance" && page === "Profit & Loss") return <FinancialStatementPage profit />
  if (moduleId === "finance" && page === "Financial Reports") return <ReportsPage />
  if (moduleId === "reports") {
    if (!page || page === "Management Reports") return <ReportsPage />
    if (page === "Job Profitability") return <ProfitabilityPage />
    if (page === "Aging Analysis") return <AgingPage />
    if (page === "Tax Reports") {
      const taxReports = registerDefinitions.find((item) => item.key === "tax-reports")
      if (taxReports) return <ManagedRegisterPage definition={taxReports} />
    }
    if (page === "Custom Reports") return <CustomReportsPage />
  }
  return null
}

