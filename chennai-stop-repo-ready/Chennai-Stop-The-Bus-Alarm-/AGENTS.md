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

## App architecture

- Keep tracking, geospatial helpers, and browser preferences in `src/features/tracking`; separating GPS lifecycle from the dashboard makes alarm rules testable.
- Dynamically load Leaflet behind ClientOnly because its imports require browser DOM APIs during SSR.
- Use the bundled OpenStreetMap stop catalog for keyless local search, and allow precise map-picked destinations because community stop locations may vary.
- Use localStorage for stops and settings; location data is ephemeral and GPS starts only on explicit user action.
- The service worker caches only the public app shell and handles notifications; never cache map tiles, API responses, or claim guaranteed background GPS.
- Keep persistent configuration separate from ephemeral GPS fixes; restore interrupted journeys only with an explicit fresh start.
- GPS and demo share a one-shot proximity gate but use separate data sources; demo distance never enters the location marker or stored journey.
- Discard stale/session-mismatched readings and gate alerts by reported accuracy plus boundary debounce; tests cover these reliability rules.
