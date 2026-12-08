# CLAUDE

Project-specific guidance for AI coding agents.

## LearnSmart LMS — frontend conventions

Context: `docs/` (SAD + scope/estimate, Vietnamese). Stack: Vite + React 19 + TS, Astryx (theme `learnsmart`
extends Neutral), Tailwind v4 via the Astryx bridge, React Router, TanStack Query, react-hook-form + zod.
API contract: `docs/LMS-frontend-integration.md` (OAuth2 password grant at `/o/token/`, REST at `/api/v1/`, errors
`{code, message, errors, request_id}`, roles `learner` / `group_admin` / `course_admin`). Paths in `src/lib/api/endpoints.ts`; feature
APIs + TanStack hooks in `src/features/*/api`. The backend covers auth, learner, lessons (video / SCORM / survey), certificates, group admin (course settings: learning mode, `allow_seek`, optional lessons; course reports, group certificates, group learning paths, accent color, learner `eid`) and survey results; the rest (dashboard,
learner progress, catalog, uploads, avatar upload, support contacts) is mock-only and hidden against the real backend via `src/config/features.ts`.
Two admins per group (since 2026-12-08), both set by the super admin in Django Admin: the **group admin** (`is_admin`; manages the people — learners, EIDs, group settings and accent color) and the **course admin** (`is_course_admin`; manages the courses — topics, course settings incl. `allow_seek`, the group's learning paths, library delete). Both see every tab of the group; writes are gated per group with `GroupRights` (`canManagePeople` / `canManageCourses`, `features/auth/model/permissions.ts`), and the API re-checks. `/me` has `admin_groups` and `course_admin_groups`. The old "course staff" flag is gone. `allow_seek: false` is enforced by the SPA only (`useSeekLimit`). Mock-only: `master_admin` and the per-course catalog `courseAdmins`. Learning paths belong to one group (`/groups/{id}/learning-paths/`, the group's "Learning path" tab).
`VITE_API_MOCK=true` runs an MSW mock backend (`src/mocks`) on the same URLs, **in the real backend's shapes**. **When adding or changing an endpoint, update together:** the API function,
its mock handler, and `src/mocks/api-contract.test.ts` (`npm test`). Real-backend smoke test: `src/integration` (see README).

- **Colors**: primary buttons are black (`--color-accent`). The brand color is a highlight only: LS-orange `#f58220`
  by default, or the group's accent color (`accent_color`, picked in "Chỉnh sửa lớp học"; `src/features/accent` writes it
  over the `--ls-color-brand*` tokens at runtime, and the UI is black while it loads). Use the brand utilities —
  `bg-brand`, `bg-brand-subtle`, `text-brand-strong` (text on white), `text-brand-bright` (on dark), `text-on-brand` (text on a
  brand fill; white on LS-orange), `text-brand-ink` (glyphs on it), `<Badge variant="brand">`, `brand-soft` tint — never a
  fixed orange. `ls-orange*` is LearnSmart's own orange (certificates) and does not follow the group.
  Status colors = Astryx defaults. Tailwind's default palette is disabled on purpose; never add hex values in code
  (exceptions: the theme, `src/lib/color`, the accent presets).
  Theme changes go in `src/themes/learnsmart/learnsmartTheme.ts`, then `npm run theme:build`.
- **Icons**: lucide-react only, rendered through `AppIcon` (or passed as the `icon` of Astryx nav items). No emoji/text icons.
- **Styling**: Astryx component props first, then token-backed Tailwind classes. No inline `style` (ESLint enforced).
- **Motion**: framer-motion only, via `m.*` / `m.create()` (app is wrapped in `LazyMotion strict` + `MotionConfig reducedMotion="user"`); presets in `src/shared/motion/`.
- **Content**: all UI copy lives in `src/content/vi/*`; never hard-code display text in JSX.
  UI config is data (`src/shared/config/nav.*.ts`, route `handle`), rendered by generic components.
- **Structure**: `src/features/<feature>/{api,model,components,pages}`; pages bind data (hooks) + content →
  presentational components (props only). Shared pieces in `src/shared/{components,hooks,layouts,config}`.
- **Routing**: URLs only via `src/app/router/paths.ts`; route permissions via `handle.requires` (see
  `features/auth/model/permissions.ts`, SAD 5.7).
- **Accessibility**: every page starts with one h1 (`Page`/`PageHeader`); icon-only controls need a `label`;
  status never by color alone; keep `jsx-a11y` lint clean; clickable things get `cursor-pointer` (global rule in
  `src/styles/index.css`).
- **Docker / CI**: dev runs in Docker (`make up`, `make check`; no host Node). The production image is nginx with runtime config (`/env-config.js` from `LMS_*`, read by `src/config/env.ts`); `/scorm/` is proxied to the backend. CI = test + build, no deploy. Branches `master` / `staging`, Conventional Commits (`make hooks`), never push unless asked.
- **Verify**: `npm run typecheck && npm run lint && npm test && npm run build`. The user tests UI manually — don't run visual tests.

<!-- ASTRYX:START -->
Astryx v0.7.17 · 174 components
CLI: run every command as `npx astryx <cmd>` (shown below as `astryx ...`).

SETUP (once, in app entry e.g. main.tsx) — without these, components render unstyled:
  import "@astryxdesign/core/reset.css";
  import "@astryxdesign/core/astryx.css";

WORKFLOW — start every page from a template, never from scratch:
1. `astryx build "<idea>"` — names the template to scaffold from and the parts it lacks.
2. `astryx template <name> <path>` — scaffold it; keep its frame, gap and padding; replace the content.
3. `astryx component <Name>` to read props before using one; `astryx template <Block>` prints a block example to read for a part it lacks. Astryx names differ from other libraries: buttons, badges, tokens and tabs take their text in `label` (Text, Heading and Link take children), booleans start with `is` or `has` (`isOpen`, `isDisabled`), and every input takes `value` and `onChange`.
Changing an existing page? Keep it: skip step 2 and add components inside its sections; read a block example when it helps.
Before you deliver a build, run `astryx doctor --built <dir>`; don't deliver it if it fails.

RULES:
- No <div> — components handle all layout and spacing.
- Read `astryx docs layout` before changing a template's frame.
- Dense data = rows (Table, List/Item), not Card-wrapped lists. Badge = counts only.
- Style with component props first, then Tailwind utilities backed by tokens. No raw hex/px.
- THEMES: palettes and custom colors go through the theme, never :root overrides; so does a denser or roomier app (`editor set <name> spacing tight`), never gap and padding changes page by page. A change to one kind of part (the sidebar, its selected item, the gaps in a form) is a theme change too, not props on one page: `editor how "<ask>"` names the `set … --on <part>` line. No app yet: `astryx experimental theme preview app <dir>` makes a starter app that shows the theme. To make or change a theme (colors, fonts, corners, spacing, a look from a picture), prefer the experimental theme editor over hand-written theme files: `astryx experimental theme editor new <name> --like neutral`, then `editor set <name> <thing> <value>` or `editor how "<what you want>"`; wire it with `astryx theme add <name>`; after each change look at it with `astryx experimental theme editor show <name> --png` (takes pictures of real components) and open the PNGs it writes; a theme change is not done until you have looked at the pictures. In code, extend an imported theme to customize it; `theme eject <slug>` only forks source. See `astryx docs theme`.
- SELF-CHECK: re-read the file; replace any style={{…}}, raw <div>/<span>, imported .css/@apply, or hardcoded/arbitrary value (bg-[#fff], p-[13px]) with the component or a token-backed utility.

`astryx help` lists every command. Key ones beyond the workflow:
  search "<query>"   find any component / hook / doc / template
  discover <words>   integrations you could add
  docs <topic>       getting-started, principles, tokens, theme … (`astryx docs` lists all)
  docs cli           commands and API reference
  docs authoring     build an integration package, and every field it holds
  upgrade --from <old version> --apply   run after a dependency bump
To remove this block, run `astryx init --remove-agents`, which removes it from the agent files at the project root and in the folder you run it in; from any other file it leaves, delete everything from ASTRYX:START to ASTRYX:END.
<!-- ASTRYX:END -->
