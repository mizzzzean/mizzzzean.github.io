# BeforeItMelts

**嘘，山上下雪了。** 附近雪友之间按天出租滑雪 / 单板装备的网站：https://beforeitmelts.fyi

A Chinese-language site (with an English switch) where nearby riders rent ski and snowboard gear to each other by the day. Owners list an item and the days it is free; renters request days; the two meet in person to hand it over. Payment happens off-site.

The site at https://beforeitmelts.fyi is served from this branch.

## Files

| Path | What it is |
|---|---|
| `index.html` | The whole site: HTML, CSS and one inline script. It calls Supabase directly for sign-in (email code or Google) and data (database functions). |
| `version.txt` | Build number. An open page reloads once when this differs from `BUILD` in `index.html`. |
| `og.png` | Link-preview image. |
| `next/index.html` | Redirects old `/next` links to `/`. |

## Notes

- If `SUPABASE_URL` in `index.html` is empty, the page runs in preview (DEMO) mode with data kept in the browser.
- The database SQL is kept on the `claude/schema-transfer` branch.
