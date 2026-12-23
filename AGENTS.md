# Project instructions

<!-- personal-os:engineering:start -->
## Engineering defaults · v1.1
- Reuse a compatible project stack. Document any new runtime and its rollback.
- Default to strict TypeScript for products and APIs, Astro for sites and React for apps.
- Use typed Python for data, AI, automation and creative workers. Defer new Django stacks.
- Use SQL constraints and transactions for persistent business rules.
- Keep existing Go tools. Add Go for justified services or Rust for measured or native needs.
- Keep Blood and Rattle on the watchlist only. Skip trials for settled decisions.
- Validate external data at runtime and enforce authorization on the server.
- Test applicable isolation, failure, retry and recovery paths with synthetic fixtures.
- Keep secrets and private records out of prompts, logs and fixtures.
- Prefer pnpm and uv. Commit lockfiles and require locked installs.
- Pin new Astro templates to TypeScript 6.0.3 and verify checker, build and tests.
- Wait seven days for releases and review packages under 30 days old.
- Review install scripts. Document narrowly scoped urgent security exceptions.
- Consult .personal-os/Dependency-Policy.md for dependency changes. Preserve stricter local rules. If that path is missing, run project intake.
- Verify host roles in .personal-os/Host-Registry.md before any server work.
- Verify the machine, account and allowed path against private inventory before changes.
- Never target by server number or clean outside approved registered roots.
- Read .personal-os/Personal-Language-Guide.md only for open choices. Keep existing approval gates.
<!-- personal-os:engineering:end -->
