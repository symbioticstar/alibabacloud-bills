# Repository Guidelines

## Project Structure & Module Organization
- `src/app` hosts the Next.js App Router pages, layout, and API routes (for example `src/app/api/billing/*/route.ts`).
- `src/components` contains reusable React components, with shadcn/ui primitives under `src/components/ui`.
- `src/lib` holds shared utilities and billing helpers.
- `public` is for static assets; global styles live in `src/app/globals.css`.
- Root configuration includes `next.config.ts`, `oxlint.json`, `tsconfig.json`, and `components.json` (shadcn settings).

## Build, Test, and Development Commands
Use `pnpm` (preferred because of `pnpm-lock.yaml`):
- `pnpm dev`: start the Next.js dev server with hot reload.
- `pnpm build`: create a production build.
- `pnpm start`: run the production server after a build.
- `pnpm lint`: run oxlint (fast Rust-based linter for TypeScript and React).

## Coding Style & Naming Conventions
- TypeScript with strict mode enabled; keep types explicit for API payloads and responses.
- Indentation uses 2 spaces; strings use double quotes, matching current source style.
- React components are `PascalCase`, hooks are `useCamelCase`, and API routes follow `route.ts` naming.
- Prefer path aliases like `@/components` and `@/lib` (see `tsconfig.json`).
- UI styling uses Tailwind CSS; avoid inline styles unless necessary.

## Testing Guidelines
- No automated test framework is configured yet. If you add tests, document the runner and add a `pnpm test` script.
- Keep tests close to the code (`*.test.tsx` next to components or in `__tests__/`).

## Commit & Pull Request Guidelines
- There is no commit history yet, so no established convention. Use short, imperative summaries (example: "Add billing API route").
- PRs should include a concise description, testing notes, and screenshots for UI changes. Link related issues when applicable.

## Security & Configuration Tips
- Do not commit credentials. Use `.env.local` for API keys or secrets.
- Treat browser-stored data (like access keys saved to local storage) as sensitive and avoid logging it.
