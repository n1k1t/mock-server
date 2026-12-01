### Project structure

`@n1k1t/mock-server` is a toolkit to intercept, transform and simulate HTTP/WS traffic with type-safe expectations. It ships a server, clients (onsite/remote) and a web GUI.

**Root:**

- `<rootDir>/src/`: Source code of the package (server-side code is compiled by `tsc` into `lib/`).
- `<rootDir>/types/`: Global utility TypeScript types (`TFunction`, `PickWithType`, `SetRequiredKeys`, etc.) re-exported from the package.
- `<rootDir>/test/`: Local playground used by `npm run start:dev` (not a test suite): runs a `MockServer` with example providers in `test/providers/`.
- `<rootDir>/skills/`: AI agent skills shipped for package users (`basic`, `extensions`).
- `<rootDir>/public/`: GUI build output (`npm run gui:build`), served by the server. Not committed.
- `<rootDir>/lib/`: Server build output (`npm run server:build`). Not committed.
- `<rootDir>/coverage/`: Test coverage reports (only `cobertura-coverage.xml` is committed).
- `<rootDir>/vite.config.ts`: Vite config for the GUI (dev server on port `13001`, build into `public/`).

**Source (`<rootDir>/src/`):**

- `index.ts`: Package entry point, re-exports public API (`config`, server, client, logger, meta, expectation types).
- `config/`: Global package configuration (`Config` model with defaults, overridable via `MOCK_CONFIG` env or `config.merge()`).
- `logger/`: `Logger` with levels and value serializers.
- `meta/`: Request meta context (`requestId`, `operationId`) propagated via `AsyncLocalStorage` (`metaStorage`).
- `utils/`: Shared helpers (`cast`, `wait`, `parseJsonSafe`, `formatHeaders`, socket.io streams, etc.).
- `expectations/`: Expectations engine:
    - `models/`: `Expectation`, `ExpectationsStorage` and the base `ExpectationOperator`.
    - `operators/`: Operator implementations (`*.operator.ts`): `$and`, `$or`, `$not`, `$if`, `$switch`, `$has`, `$set`, `$merge`, `$remove`, `$exec`, root.
    - `utils/`: JSON, location, schema validation and tags helpers.
    - `errors/`, `types.ts`: Errors and expectation schema types.
    - `__utils__/`: Test helpers (e.g. `buildExpectationContext`).
- `server/`: Mock server (`MockServer` class in `index.ts`):
    - `models/`: Core server entities: `Provider` (expectations group), `Router`, `Transport`, `Executor`, request `context`, `History`, `Container`, `WebSocket`, `Reply`, `Endpoint`, `Service`, exchanges. Most entities have a `model.ts` and a `storage.ts`.
    - `transports/`: Traffic transports: `http.transport`, `ws.transport` and `system/` transports (`http.transport`, `io.transport`) for internal API and GUI. Each has `context.ts`, `executor.ts`, `index.ts`.
    - `endpoints/`: System API endpoints (`<entity>.<action>.endpoint.ts`) built with `EndpointFactory`.
    - `services/`: Server services (`*.service.ts`): redis, history, containers, metrics, shutdown.
    - `utils/`: Server helpers (validation, rx converters).
    - `types/`: Server context types.
- `client/`: Clients to manage the mock server:
    - `onsite.ts`: `OnsiteClient`, works with a provider in the same process.
    - `remote.ts`: `RemoteClient`, works with a remote server over HTTP.
    - `methods/`: Client methods (`<entity>.<action>.method.ts`) built with `ClientMethod` and registered for `remote`/`onsite`.
    - `models/`, `errors/`, `helpers/`: Base client/method models, request errors, expectation helpers.
- `gui/`: Web GUI (Vite, Handlebars, SCSS; built separately with its own `src/gui/app/tsconfig.json`):
    - `index.html`, `assets/`, `styles/`: Page, fonts/icons, global styles.
    - `app/main.ts`, `app/setup.ts`, `app/context.ts`: GUI entry point, setup and shared context.
    - `app/models/`: Base GUI models (`Component`, `Section`, `Button`, `Form`, storages).
    - `app/components/`: Reusable components (`<name>.component/` with `index.ts` and `style.scss`).
    - `app/sections/`: Pages (`<name>.section/`: expectations, history, analytics, settings) with own components and `.hbs` templates.
    - `app/services/`, `app/handlebars/`, `app/types/`: GUI services, Handlebars helpers/partials, types.

**Conventions:**

- Unit tests are placed next to source files as `*.spec.ts` (Jest, `jest-extended`); snapshots in `__snapshots__/`.
- Every directory exposes its public API through `index.ts` barrel re-exports.
- File names use kebab-case with a kind suffix: `*.endpoint.ts`, `*.method.ts`, `*.operator.ts`, `*.service.ts`, `*.error.ts`, `*.transport/`, `*.component/`, `*.section/`.

**Commands:**

- `npm test`: Run Jest tests.
- `npm run build:check`: Type check server and GUI (runs on pre-commit hook).
- `npm run build`: Build server (`lib/`) and GUI (`public/`).
- `npm run start:dev`: Run GUI dev server and playground server (`test/`) on port `13000`.
