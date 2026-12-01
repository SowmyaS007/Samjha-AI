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
  which are enabled; `add_connector` only returns the dashboard link. When a
  connector is enabled, calls go through the connector gateway and need
  `LOVABLE_API_KEY`. When Lovable does not provide one, users can bring their
  own key and store it in Secrets.
- **Secrets.** Lovable manages them. Do not put secret values in the repo.
<!-- LOVABLE:END -->

## Saarthi AI project rules

- Interface text lives in `src/lib/i18n.ts`, one entry per language for every key; components read it through `useSaarthi().t`, never hard-code copy. Why: the whole interface must follow the selected language.
- Language, the current document and both conversations live in `SaarthiProvider` (`src/lib/saarthi-context.tsx`). Only the language (localStorage) and the AI explanation (sessionStorage) are kept in the browser; uploaded files are never stored. Why: privacy, and no accounts in the MVP.
- AI calls go only through `src/lib/saarthi.server.ts` behind the server functions in `saarthi.functions.ts`, and return typed `{ ok, error }` results. Why: safety rules and the key stay on the server.
- Upload limits are defined once in `src/lib/upload-rules.ts` and reused by the UI and the server schema. Why: one source for allowed types and size.
- Voice uses the browser's own speech recognition and synthesis via `src/hooks/use-speech.ts`; every voice control needs a typed fallback and a visible "unavailable" state. Why: support varies by browser and language.
- Demo content must carry the Demo badge and never be shown as AI analysis; AI output must carry the AI-generated badge and note. Why: required by the product brief.
- AI calls stream (`streamResponse`) and are read to the end on the server, with no time limits or abort timers. Why: a cancelled AI call still bills, and one long silent request can be cut off by the host.
- A missing or placeholder `LOVABLE_API_KEY` must surface as the `not_configured` result and the in-app notice, never as a generic error; the app must still start without the key. Why: self-hosted and Docker runs have no platform-managed key.
