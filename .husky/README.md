# Husky Git Hooks

This project uses Husky to run automated checks before commits.

## Configured Hooks

### pre-commit
Runs `lint-staged` which executes:
- `oxlint` on staged TypeScript/TSX files
- `vitest related --run` to test files related to changes

### commit-msg
Validates commit messages follow conventional commit format (warning only):
- Format: `<type>: <description>`
- Types: feat, fix, docs, style, refactor, test, chore, perf, ci, build, revert

## Bypassing Hooks

If you need to bypass hooks (use sparingly):
```bash
git commit --no-verify -m "your message"
```

## Troubleshooting

If hooks don't run after pulling:
```bash
pnpm prepare
```
