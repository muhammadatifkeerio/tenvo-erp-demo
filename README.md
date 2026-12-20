# Tenvo ERP

Tenvo ERP provides a workspace for Clearflow customs clearance and freight forwarding operations. It includes consignment tracking, documentation, client billing, vendor bills, expenses, financial journals, reporting and company settings.

## Running locally

Use a current Node.js release with the built-in SQLite module and install dependencies with Bun.

```sh
bun install
bun run dev
```

Open [localhost:3000](http://localhost:3000). Workspace records are stored in `.data/tenvo.sqlite` by default. Set `TENVO_DATA_PATH` to use a different SQLite file. Keep a backup of that file when retaining workspace records.

The initial workspace contains records derived from the supplied operations reference and illustrative linked transactions. The overview's reference-period metrics and charts remain the supplied snapshot. The recent consignment table and module registers use the persistent workspace records.

## Workflows

- Create and edit jobs, record document readiness and update clearance status.
- Maintain client and vendor contact profiles and review linked activity.
- Create, issue and pay invoices. Record client advances and review ledgers.
- Record expenses, approve and pay vendor bills using a cost account.
- Review generated journal entries, post balanced manual entries and reverse manual postings.
- Review account balances and manually reconcile posted cash and bank entries against a statement.
- Maintain tax and compliance records, save grouped reports, print job forms and review recorded changes.

Changes save to the local workspace. Concurrent edits are checked against a workspace revision. If another session has saved changes, reload the saved records before continuing.

On Vercel, each browser starts with the bundled records and stores its own changes in browser storage. Changes are not shared between viewers or devices. Connect a hosted database before using the deployment as a shared workspace.

## Checks

```sh
bun run lint
node node_modules/typescript/bin/tsc --noEmit
bun run test
bun run build
```

Browser tests use Microsoft Edge and a separate SQLite file. The application uses local workspace storage. External filing services and bank statement imports are not connected.
