# Contributing to Nexus Transit

Thanks for helping improve Nexus Transit.

## Development Workflow

1. Create a focused branch from `main` (e.g., `feat/scenario-export` or `fix/firestore-sync`).
2. Keep changes scoped and preserve server-side handling of `GEMINI_API_KEY` in `server.ts`.
3. Do not commit `.env` files, API keys, or service credentials.

## Verification Checklist

Before opening a pull request, run:

```bash
npm run lint
npm run build
```

If you modify standalone scripts under `python/`, verify they run cleanly with Python 3.10+ without adding unnecessary third-party dependencies.

## Documentation Updates

- Update `docs/ARCHITECTURE.md` if you add/rename agents, MCP tools, or API routes.
- Update `docs/BENCHMARKS.md` if you change baseline scenario metrics or chart schemas.
- Clearly distinguish simulated benchmark values from measured production metrics.
