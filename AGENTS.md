<!-- LOVABLE:BEGIN -->
> [!IMPORTANT]
> This project is connected to [Lovable](https://lovable.dev). Avoid rewriting
> published git history — force pushing, or rebasing/amending/squashing commits
> that are already pushed — as it rewrites history on Lovable's side and the
> user will likely lose their project history.
>
> Commits you push to the connected branch sync back to Lovable and show up in
> the editor, so keep the branch in a working state.

## What Lovable manages

Rules outside this block are the project's own. Change the pieces below in
Lovable, not by hand. With the [Lovable MCP](https://mcp.lovable.dev)
connected, `send_message` asks Lovable to do it; otherwise ask the user to
use the editor.

- **Database.** Do not add or edit `supabase/migrations/` or `drizzle/`.
  Ask Lovable to change the schema.
- **Generated files.** Do not edit a file whose header says it is automatically
  generated.
- **AI gateway.** Keep model calls on Lovable's gateway, and keep
  `LOVABLE_API_KEY` out of browser code.
- **Connectors.** Lovable provides native connectors. `list_connectors` shows
  which are enabled; `get_connector_setup_url` only returns the dashboard link. When a
  connector is enabled, calls go through the connector gateway and need
  `LOVABLE_API_KEY`. When Lovable does not provide one, users can bring their
  own key and store it in Secrets.
- **Secrets.** Lovable manages them. Do not put secret values in the repo.
<!-- LOVABLE:END -->

## Project rules
- Ledger data is offline-first: `src/lib/sync-engine.ts` keeps a localStorage cache + ordered op queue and syncs straight to the user's external Supabase tables via the browser client; the external project's RLS is the access gate. Why: the app must keep working without internet without an intermediate API server.
- The `/` route uses `ssr: false` because everything it renders comes from browser storage.
- Service worker registers only through `src/lib/register-sw.ts` (vite-plugin-pwa generateSW, never in preview/dev). Why: SW in preview breaks Lovable previews.
- Migration status lives in `.lovable/migrate-external-project/ledger.json`.
- Keep install-prompt handling in `InstallAppButton`: use the browser event only once, offer platform instructions when unavailable, and hide in standalone mode. Why: installation availability belongs to the browser, not account state.
- Derive the dashboard net amount in `calculateFinancialStats` and pass it to `DashboardStats`; keep it separate from transaction profit. Why: all displayed financial totals must share the offline snapshot and one tested calculation.

- Keep UI translations and locale direction in the shared language provider; never translate stored customer names or notes. Why: language switching must leave ledger data unchanged.

- Currency display lives in the shared CurrencyProvider and uses IP-country metadata from the same-origin endpoint; never convert ledger values or infer currency from language/phone. Why: geolocation changes presentation only.

- Credit preferences sync through the external account-owned `credit_settings` table with a per-account offline patch queue; never store them in auth metadata or the unrelated Cloud database. Why: account settings must follow the ledger identity and preserve offline edits.
