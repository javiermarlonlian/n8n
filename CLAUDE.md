# CLAUDE.md

This file provides guidance to Claude Code (claude.ai/code) when working with code in this repository.

## Repository layout

n8n is a pnpm + Turborepo monorepo. Workspaces are declared in `pnpm-workspace.yaml` (`packages/*`, `packages/@n8n/*`, `packages/frontend/**`, `cypress`). Node >= 20.15 and pnpm >= 10.2.1 are required (`packageManager` pins pnpm@10.2.1). A shared dependency catalog (`catalog:`, `catalog:frontend`) in `pnpm-workspace.yaml` centralizes versions — use `catalog:` refs in `package.json` rather than hardcoding versions for shared deps.

Top-level packages and what lives where:

- `packages/cli` — the `n8n` binary (oclif). Contains the Express server (`server.ts`, `abstract-server.ts`), REST controllers (`src/controllers`), TypeORM entities and migrations (`src/databases`), scaling/queue mode (`src/scaling`, Bull-based), task runner orchestration (`src/task-runners`), webhooks, auth/SSO/LDAP, license, public API, and CLI subcommands under `src/commands` (`start`, `worker`, `webhook`, `execute`, `execute-batch`, `import`, `export`, `db`, `ldap`, `license`, `user-management`, `mfa`, …). This is the runtime entry point.
- `packages/core` — workflow execution engine (`src/execution-engine`), node loading, binary data service, credentials encryption, and `node-execute-functions.ts` (the helpers every node sees at runtime). Changes here are sensitive — the CONTRIBUTING guide says to contact n8n before modifying `packages/core`.
- `packages/workflow` — framework-agnostic workflow types and runtime (`Workflow.ts`, `WorkflowDataProxy.ts`, `Expression.ts`, `NodeHelpers.ts`, `Extensions/`). Imported by both backend and frontend, so it cannot depend on Node-only APIs.
- `packages/nodes-base` — the ~300 built-in nodes and ~380 credentials. Nodes and credentials ship via the `n8n` field in `package.json`. A pre-build script runs `n8n-generate-translations` and `n8n-generate-metadata`; linting includes `scripts/validate-load-options-methods.js`.
- `packages/@n8n/nodes-langchain` — AI/LangChain nodes (agents, chains, LLMs, embeddings, vector stores, retrievers, memory, tools, triggers). Kept separate from `nodes-base`.
- `packages/node-dev` — CLI to scaffold custom nodes.
- `packages/frontend/editor-ui` (`n8n-editor-ui`) — Vue 3 + Pinia + Vite workflow editor. Uses `@vue-flow`, CodeMirror, vue-i18n. Served by the CLI in production; runs on port 8080 in dev (proxying to the backend on 5678).
- `packages/frontend/@n8n/design-system`, `@n8n/chat`, `@n8n/composables` — shared frontend libraries.
- `packages/@n8n/*` — internal libraries consumed across the monorepo:
  - `api-types` — shared request/response DTOs between backend and frontend.
  - `config` — strongly-typed env-var config (convict-style, decorator-based, built on `@n8n/di`).
  - `di` — dependency injection container (custom fork of `typedi`, see `packages/@n8n/di/README.md`). Uses `@Service()` decorators and requires `experimentalDecorators` + `emitDecoratorMetadata`.
  - `permissions` — RBAC scopes shared by backend and frontend.
  - `task-runner` — the out-of-process Code-node sandbox executor (replaces the legacy in-process vm).
  - `client-oauth2`, `imap`, `benchmark`, `codemirror-lang`, `json-schema-to-zod`, `utils`, `eslint-config`, `typescript-config`, `vitest-config`, `storybook`.
- `cypress/` — end-to-end tests (Cypress 13). Its own pnpm workspace member.
- `docker/images/{n8n,n8n-base,n8n-custom}` — Dockerfiles. `docker-compose.yml` at the root is the dev-container compose.

## Build, run, test

All commands are run from the repo root unless noted. Turbo wires up cross-package dependencies — you rarely need to `cd` into a package.

- `pnpm install` — bootstrap the monorepo. `prepare` runs `lefthook install`; `preinstall` blocks accidental `npm install`.
- `pnpm build` — build everything (Turbo fans out `^build`). Narrower variants: `pnpm build:backend`, `pnpm build:frontend`, `pnpm build:nodes`.
- `pnpm typecheck` — `tsc --noEmit` across all packages.
- `pnpm dev` — run every package in watch mode in parallel, except design-system, chat, and task-runner. Starts the backend (5678) and editor-ui (8080). Related variants: `dev:be` (no editor-ui), `dev:fe` (editor-ui + design-system), `dev:ai` (langchain nodes + cli + core).
- `pnpm start` — run the built `n8n` binary from `packages/cli/bin/n8n`. `pnpm start:tunnel` adds `--tunnel`. `pnpm worker` / `pnpm webhook` start the queue-mode worker/webhook processes.
- `pnpm lint` / `pnpm lintfix` — ESLint via Turbo. Use `lint:backend`, `lint:frontend`, or `lint:nodes` to scope it; these are the fastest way to iterate. Do not add `ts-ignore` — the contribution guide forbids it.
- `pnpm format` / `pnpm format:check` — Biome for JS/TS/JSON, Prettier for `.vue/.yml/.md/.css/.scss` (split is enforced by `lefthook.yml`). Biome config is at `biome.jsonc`: tabs, 100-col, single quotes, trailing commas. Biome's linter is disabled; ESLint handles lint rules.
- `pnpm test` — runs `turbo run test` across every package. Use `pnpm test:backend`, `pnpm test:frontend`, or `pnpm test:nodes` to narrow scope (these run with `--concurrency=1`). Backend/nodes use Jest; editor-ui/design-system/chat use Vitest. Per-package:
  - Run a single backend file: `cd packages/cli && pnpm test -- path/to/file.test.ts` (Jest passes args through) or `pnpm jest path/to/file.test.ts`.
  - Backend DB variants in `packages/cli`: `pnpm test:sqlite` (default), `test:postgres`, `test:mariadb`, `test:mysql`. The test suite picks up `DB_TYPE` from env.
  - Frontend single test: `cd packages/frontend/editor-ui && pnpm vitest path/to/file.spec.ts` (or `pnpm test:dev` for watch).
- `pnpm dev:e2e` / `pnpm dev:e2e:server` / `cd cypress && pnpm test:e2e:all` — Cypress. Run `pnpm cypress:install` once first. Stop any running dev server before starting e2e (they both bind 5678).
- `pnpm clean` — wipe every `dist/` and `.turbo/`. `pnpm reset` runs `scripts/reset.mjs` via zx (nuke node_modules + caches).

Pre-commit hooks (`lefthook.yml`) auto-run Biome on staged JS/TS/JSON and Prettier on staged Vue/YAML/Markdown/CSS. Staged files get re-added after formatting. Hooks are skipped during merges/rebases.

## Architecture notes

- **Execution flow.** The CLI boots an Express server (`packages/cli/src/server.ts`) that mounts controllers in `src/controllers`. Triggered or manual runs go through `workflow-runner.ts` → `workflow-execute-additional-data.ts` → the engine in `packages/core/src/execution-engine`. Active workflows (triggers/webhooks) are tracked by `active-workflow-manager.ts` and `active-executions.ts`; webhooks are served from `src/webhooks`.
- **Scaling / queue mode.** When `EXECUTIONS_MODE=queue`, `src/scaling` (Bull + Redis) dispatches executions to `worker` processes and routes inbound webhooks through `webhook` processes. `multi-main-setup.ee.ts` coordinates active-trigger ownership across multiple main instances. Pub/sub is under `src/scaling/pubsub`.
- **Task runners.** The Code node (and related) runs in a separate process under `packages/@n8n/task-runner`, orchestrated by `packages/cli/src/task-runners` (`task-broker`, `task-managers`, `task-runner-process.ts`, lifecycle + OOM detectors). Prefer extending this path over adding logic to the in-process fallback.
- **Database.** TypeORM (`@n8n/typeorm` fork). Entities live in `packages/cli/src/databases/entities`, migrations in `src/databases/migrations` (per-DB subfolders for sqlite / postgres / mysql / mariadb). When you add an entity field, write a migration for every DB dialect — tests run against sqlite by default, CI also runs postgres/mariadb/mysql.
- **Dependency injection.** Backend services use `@n8n/di` (`@Service()` decorator, `Container.get(Foo)`). New singletons should be registered as DI services; tests can override them via `Container.set`. `reflect-metadata` must be imported at the entrypoint.
- **Config.** Env-var–driven config is defined as decorated classes in `packages/@n8n/config`. Access via DI (e.g. `Container.get(GlobalConfig)`). Don't read `process.env` directly in new code.
- **Shared types.** API request/response DTOs go in `@n8n/api-types` so backend and frontend stay in sync. Workflow-level types (node interfaces, execution data, expressions) belong in `packages/workflow`.
- **Nodes.** Each node lives in `packages/nodes-base/nodes/<Name>/` with versioned variants (e.g. `Switch/V3`). New versions are registered via `VersionedNodeType`. Workflow tests for nodes use the pattern under `packages/nodes-base/nodes/Switch/V3/test` (see CONTRIBUTING). Credentials live in `packages/nodes-base/credentials/`. After adding nodes/creds you must list them in the `n8n` field of that package's `package.json`; the build also runs codegen for i18n and metadata.
- **Frontend state.** `editor-ui` uses Pinia stores under `src/stores`, Vue Router under `src/router.ts`, views under `src/views`, and reusable components under `src/components`. The canvas is Vue Flow–based. Design-system components are consumed from `@n8n/design-system`; do not duplicate primitives there.
- **Enterprise code.** Files suffixed `.ee.ts` (and folders ending `.ee`) are Enterprise Edition features gated by license checks. They are source-available under `LICENSE_EE.md` but not covered by the Sustainable Use License — treat them with care.

## Contribution conventions

- **PR titles** follow Angular-style conventional commits, enforced by `.github/pull_request_title_conventions.md`: `<type>(<scope>): <Summary>` with type in `build|ci|chore|docs|feat|fix|perf|refactor|test` and scope in `API|benchmark|core|editor|<nodeName> Node`. Summary is imperative, capitalized, no trailing period, no ticket IDs. Append `(no-changelog)` to skip the changelog; `!` before `:` marks breaking changes.
- **Breaking changes** must also be appended to `packages/cli/BREAKING-CHANGES.md`.
- **Community PRs** must include tests (unit and/or workflow tests for nodes), stay small/single-purpose, and cannot add new first-party nodes unless pre-agreed with the n8n team (auto-closed otherwise).
- No `ts-ignore`; reuse parameters/components instead of duplicating; obey ESLint/Biome output.
