# LearnSmart LMS — Frontend

SPA for the LearnSmart LMS (learner + admin), deployed to Cloudflare Pages. Architecture: `docs/`.

## Setup

```bash
npm install
cp .env.example .env.local   # then edit
npm run dev                  # http://localhost:5173
```

| Variable                  | Meaning                                                                         |
| ------------------------- | ------------------------------------------------------------------------------- |
| `VITE_API_URL`            | Backend host, without `/api/v1` (local Docker backend: `http://localhost:8000`) |
| `VITE_OAUTH_CLIENT_ID`    | Public OAuth client (`lms-default-client`)                                      |
| `VITE_TURNSTILE_SITE_KEY` | Empty while Turnstile is off on the backend                                     |
| `VITE_API_MOCK`           | `true` = mock backend in the browser, `false` = real backend                    |
| `VITE_MOCK_DELAY_MS`      | Simulated latency of mocked calls                                               |

API contract: [`docs/LMS-frontend-integration.md`](docs/LMS-frontend-integration.md).

## Docker and CI

- Dev: `make init` (or `docker compose up -d`) runs Vite on http://localhost:5173 with hot reload;
  `make check` runs what CI runs (typecheck, lint, prettier, test, build). No local Node needed.
  `/scorm/` is proxied to the backend (`VITE_DEV_BACKEND_URL`) so SCORM stays same-origin.
- Image: `make image` builds `lms-web:local` (nginx, non-root, port 8080). One image serves every
  environment: the container writes `/env-config.js` at start from these variables.

| Container variable       | Meaning                                                                    |
| ------------------------ | -------------------------------------------------------------------------- |
| `LMS_API_URL`            | Backend host, without `/api/v1`                                            |
| `LMS_OAUTH_CLIENT_ID`    | Public OAuth client (default `lms-default-client`)                         |
| `LMS_TURNSTILE_SITE_KEY` | Turnstile site key (empty = off)                                           |
| `LMS_BACKEND_UPSTREAM`   | Where nginx forwards `/scorm/` (same-origin SCORM), e.g. `http://api:8000` |

- CI (`.github/workflows/ci.yml`, push to `master` / `staging` and pull requests): typecheck, lint,
  prettier, tests, build, `astryx doctor`, then a Docker build. On `master` only, CI pushes it to Docker Hub as
  `automationteaminfra/learnsmart:frontend-latest` and `frontend-<short sha>` (one repository shared
  with the backend, which pushes `backend-*`); GitHub variables `DOCKERHUB_USERNAME`,
  `DOCKERHUB_REPOSITORY` and secret `DOCKERHUB_TOKEN`. No deploy job yet. Branches: `master` = production, `staging` = test. Enable the commit hook with
  `make hooks` (Conventional Commits).

## Mock backend (`VITE_API_MOCK=true`)

[Mock Service Worker](https://mswjs.io) answers every endpoint of the integration doc in the
browser (`src/mocks`). Requests keep their real URLs, so switching to the real backend is
only `VITE_API_MOCK=false` + `VITE_API_URL` — no code change.

Accounts (same as the backend's `make seed`), password **`Passw0rd!dev`**:

| Email                    | Role                                            |
| ------------------------ | ----------------------------------------------- |
| `groupadmin@example.com` | Group admin of both groups (also a learner)     |
| `an.nguyen@example.com`  | Learner — frontline group                       |
| `binh.tran@example.com`  | Learner — both groups                           |
| `chi.le@example.com`     | Learner blocked in the frontline group          |
| `dung.pham@example.com`  | No password yet (pending) — invitation flow     |
| `master@example.com`     | Master admin — staff and permissions (proposed) |
| `trang.dang@example.com` | Course admin of the frontline group (proposed)  |
| `admin@example.com`      | Super admin (Django Admin only, no SPA access)  |

- Groups: "Ngân hàng XYZ - Nhân viên tuyến đầu - Lớp 01" (frontline, 25 members) and
  "Ngân hàng XYZ - Cấp lãnh đạo - Lớp 01" (leaders, 5 seats). Covers come from the presets in
  `public/image/class-image` (`src/shared/config/groupCovers.ts`); a group admin picks one or
  uploads an image, and a group without a cover shows the default.
- Learning paths belong to a group: each group has "Trải nghiệm khách hàng" (its 3 CX
  courses), "Training và Đào tạo" (3) and "Quản lý và Lãnh đạo" (3) — Lớp A's are `lp-cx`,
  `lp-training`, `lp-leadership`, Lớp B's end in `-b`. Each group gets 3 CX courses plus all 6
  training and leadership courses (`binh.tran` is in both groups). `chi.le` sees the
  empty state.
- Emails are not sent: links print to the browser console and `__mock.outbox`.
- Quick links: `/reset-password?uid=u-an&token=demo`, `/set-password?uid=u-dung&token=demo`;
  `token=expired` shows the invalid-link screen.
- Rules match the doc: 5 wrong passwords lock 30 minutes, password-reset throttle 5 / 30 min,
  seat limits (leaders group: 5), 404/403 group rules, Django-like password validation.
- Changes persist for the tab (sessionStorage). `__mock.reset()` restores the seed;
  `__mock.resetThrottles()` clears rate limits and lockouts.
- Lessons (integration doc §7): every video plays one demo HLS stream (480p + 720p,
  `public/mock/media`) and every SCORM lesson one demo package (`public/mock/scorm`) that
  speaks 1.2 or 2004 depending on the lesson. Video completes at 90% watched; the SCORM quiz
  passes with the right answer. `c-cx-measure` has a video still "processing".
- Surveys (doc §7.8) and certificates (mock only): survey lessons are sent once (a copy of the
  answers goes to the outbox) and complete the lesson; finishing every lesson of a course issues
  a certificate, downloaded as a PDF the mock draws in the browser.
- Dashboard and reports (phase 3, proposed API): the 22 generated learners of the frontline group have
  deterministic progress, survey answers and certificates, so `groupadmin` sees real numbers on
  `/admin` (all groups or one), per course, per learner and per survey (CSV export).
- Staff and permissions (proposed API): `master` manages staff on `/admin/staff` — invite,
  grant modules (groups: one admin per group, so a group moves to its new admin; courses: the
  course admin of ONE group — one per group and one group each, so the group moves to its new
  course admin), lock, remove. Staff list: `groupadmin`, `trang.dang` (course admin of the
  frontline group), `huy.bui` (course admin of the leaders group, locked), `ha.do` (pending, no
  rights yet).
- Catalog (proposed API): only `master` builds courses on `/admin/courses` — modules, lessons
  (video, SCORM, survey) with drag-and-drop order, publish (only when every lesson is ready;
  drafts are hidden from learners) — and gives each course to groups ("Giao cho lớp"). The draft
  "Đón tiếp khách hàng lần đầu" (given to no group) shows the blocked publish (failed video, empty
  survey). Uploads go in parts to a fake R2; a video "encodes" for 8 s and then plays the demo
  stream. SCORM zips are really checked (`imsmanifest.xml` at the root, one SCO, 1.2 / 2004) and
  then run the demo package.
- Course admin (proposed API): `trang.dang` opens just her group (`/admin/groups/g-lop-a/courses`)
  — never the course content. Per course: required / optional, lessons in order / free, which
  videos must be watched through, and topics (`GET`/`PATCH /groups/{id}/courses/{courseId}/`);
  all apply to that group only (stored on the assignment; a newly given course starts optional,
  in free order, no video locked). `master` only gives courses to groups and has no say in these.
  A learner in several groups gets the strictest setting. She uploads to and cleans up the group library. She owns her group's
  learning paths (`/admin/learning-paths`): creates, renames, sets the description and cover,
  deletes, and fills them with the group's courses in order. `master` has no learning paths.
- Resource library (proposed API): `/admin/resources` (`master` only) lists every finished
  upload — filter by kind, state and usage, watch a ready video, see the lessons using a file,
  upload ahead, delete unused files. The lesson dialog picks a ready file from the library
  instead of uploading it again. Each group has its own library for documents (group pages).
- Certificate templates (proposed API): `master` sets each course's template on
  `/admin/certificates` — an A4 background (PNG / JPEG) and where the learner's name, employee
  code (can be switched off; printed only for learners who have one) and the completion date go
  (drag on the preview or use the sliders), then a sample PDF. Learners'
  certificates are drawn from it. To try it, download the default background from the editor
  and upload it back.
- Group accent color (proposed API): "Chỉnh sửa lớp học" (`/admin/groups/:id`) picks a color
  for the group (`accent_color`, `#RRGGBB` or null = LearnSmart orange) from presets or any
  HEX. The group's pages and the learner area wear it in place of the orange (black while the
  groups load). Seed groups have none; set one and open the learner dashboard.
- Employee code (proposed API, `employee_code`): an optional company ID per account, set by the
  group admin in "Thêm học viên" / "Sửa thông tin" and the import file (optional column), unique
  within a group (`409 employee_code_taken`). Shown next to the email in learner lists, reports,
  survey answers and the account menu; searchable and sortable. Most frontline seed learners
  have one (`XYZ-…`), a few do not.
- Profile and support (proposed API): the account menu leads to "Hồ sơ" (`/profile`: avatar,
  name / email / employee code read-only, completed courses, certificates, sign out) and "Hỗ trợ"
  (`/support`: FAQ, then the group admins' emails from `GET /me/contacts/`). A new avatar is checked
  from its bytes (JPEG / PNG / WebP only, ≤ 5 MB, header size checked before decoding), cropped
  and re-drawn as a 512 px WebP in the browser, then sent to `POST /me/avatar/`; the mock checks
  the bytes again and keeps it as a data URL. `/certificates` now redirects to the profile.
- Not simulated: XLSX import (CSV only), Turnstile.

## SCORM

A SCO finds the LMS through `window.parent`, so the package must load from the SPA's origin. The
backend serves it at `/scorm/run/<token>/…` and the SPA proxies `/scorm/` to it (Vite dev server,
the nginx of the Docker image). `ScormLessonPlayer` calls `scorm/launch/`, seeds the run-time
(`src/lib/scorm`) with the returned `cmi`, defines `window.API` / `window.API_1484_11`, then loads
the package in an iframe; commits go to `scorm/commit/`, the last one to `scorm/terminate/`.

## Real backend

Everything the backend has today (auth, learner courses / lessons / video progress / SCORM /
survey, group admin: groups, learners, topics, courses, library, survey results) is wired to it.
Dashboard, reports, certificates, staff, catalogue / uploads, resource library, certificate
templates, the group accent color, the employee code, avatar upload and support contacts have no
endpoints yet: they run only on the mock (`src/config/features.ts` hides them against the real
backend). Smoke test of the real API layer against a
seeded backend (`make seed`):

```bash
docker run --rm --network host -e HOME=/tmp -e VITE_RUN_BACKEND_IT=1 -e VITE_API_URL=http://localhost:8000 \
  -v "$PWD":/app -w /app node:22-alpine npx vitest run src/integration
```

## Scripts

| Script                                                  | Purpose                                                                           |
| ------------------------------------------------------- | --------------------------------------------------------------------------------- |
| `npm run dev`                                           | Dev server                                                                        |
| `npm run build`                                         | Typecheck + production build (`dist/`)                                            |
| `npm run typecheck` / `npm run lint` / `npm run format` | Quality checks                                                                    |
| `npm run theme:build`                                   | Rebuild the Astryx theme after editing `src/themes/learnsmart/learnsmartTheme.ts` |
| `OPENAPI_SCHEMA=<file or url> npm run gen:api`          | Generate API types into `src/lib/api/schema.d.ts`                                 |

## Stack

Vite · React 19 · TypeScript · [Astryx](https://astryx.atmeta.com/) (theme `learnsmart`, extends Neutral) ·
Tailwind CSS v4 (Astryx token bridge) · React Router · TanStack Query · react-hook-form + zod · lucide-react ·
framer-motion · hls.js · MSW (mock backend) · Vitest.

Conventions: see `.claude/CLAUDE.md`.
