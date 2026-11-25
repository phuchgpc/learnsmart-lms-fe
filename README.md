# LearnSmart LMS — Frontend

SPA for the LearnSmart LMS (learner + admin), deployed to Cloudflare Pages. Architecture: `docs/`.

## Setup

```bash
npm install
cp .env.example .env.local   # set VITE_API_BASE_URL to the Django backend
npm run dev                  # http://localhost:5173
```

The backend must allow CORS with credentials for the frontend origin (refresh token is an HttpOnly cookie).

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
framer-motion.

Conventions: see `.claude/CLAUDE.md`.
