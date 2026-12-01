### Code style

**Formatting:**

1. 2 spaces indentation, single quotes, semicolons, LF, final newline (see `.editorconfig`)
2. Trailing commas in multiline objects, arrays and arguments

**Imports:**

1. Imports should be in strict order (groups):
  - External default `import a from 'a'`
  - External entity `import { b } from 'b'`
  - Type-only `import type { c } from './c'`
  - Internal entity `import { d } from './d'`
  - Namespace `import * as e from './e'`
  - Internal default `import f from './f'`
2. Between import groups should be an empty line (if there is more than 1 group)
3. Imports inside a group should be sorted by length of code before `from` keyword (from long to short)
4. Use `import type` for imports used only as types (especially to avoid circular dependencies)

```ts
import dayjs from 'dayjs';
import _ from 'lodash';

import { WebSocketServer } from 'ws';
import { createServer } from 'http';

import type { MockServer } from '../index';

import { ProvidersStorage, Router } from './models';
import { Logger } from '../logger';

import * as services from './services';

import config from '../config';
```

**Exports:**

1. Exports should be sorted by length of code before `from` keyword (from long to short)
2. Exports should be placed right after imports
3. Every directory exposes its API via `index.ts` with `export * from './x'` or `export { default as x } from './x'`

**Naming:**

1. Interfaces are prefixed with `I` (`IServerContext`), type aliases with `T` (`TLoggerLevel`)
2. Generic parameters are prefixed with `T` (`TContext`, `TValue`) or are single letters (`T`, `K`, `U`)
3. Booleans are prefixed with `is`/`has` (`isEnabled`, `isCanceled`)
4. Files are named in kebab-case with a kind suffix (`expectations.create.endpoint.ts`, `redis.service.ts`)

**Objects:**

1. Keep empty lines between groups of object properties/class fields like in code examples
2. Use conditional spread for optional properties `...(value && { key: value })`

```ts
const context = {
  storage: new Map<string, string>(),
  stack: cast<string[]>([]),

  filters: {
    search: cast<null | string>(null),
  },
};
```

**Functions:**

1. DO NOT use `function` keyword. Use arrow functions instead
2. Prefer early returns. Separate guard blocks with empty lines

**Classes:**

1. Always specify access modifiers (`public`, `protected`, `private`)
2. Initialize fields from constructor parameters in field initializers (`public id: string = this.configuration.id ?? genUid()`), constructor body is usually empty
3. Pass options as a single `configuration` object in constructor
4. Provide `static build(...)` factory at the end of class and use it instead of `new`
5. Declare phantom type fields with `!` for type extraction (`public TPlain!: {...}`, `public TContext!: TContext`)
6. Serializable entities implement `toPlain()` / `toCompact()` returning `TPlain` / `TCompact`

```ts
export class History {
  public TPlain!: Pick<History, 'id' | 'group'>;

  public id: string = this.configuration.id ?? genUid();
  public group: string = this.configuration.group;

  constructor(protected configuration: Pick<History, 'group'> & Partial<Pick<History, 'id'>>) {}

  public toPlain(): History['TPlain'] {
    return { id: this.id, group: this.group };
  }

  static build(configuration: History['configuration']) {
    return new History(configuration);
  }
}
```

**Types:**

1. Prefer angle-bracket assertions `<T>value` and `<const>{ ... }` instead of `as`
2. Use `cast<T>(value)` from `utils` to type values in object literals
3. Use global utility types from `types/` (`TFunction`, `PickWithType`, `SetRequiredKeys`, etc.)
4. Return discriminated results for operations that can fail: `{ status: 'OK', result }` / `{ status: 'ERROR', error }`

**Errors and logging:**

1. Create a module logger with `const logger = Logger.build('Module.Name')`
2. Log errors as `logger.error('Got error while <action>', error?.stack ?? error)`
3. Custom errors extend `Error` and are placed in `errors/` (`*.error.ts`)

**Comments:**

1. Use JSDoc `/** ... */` for public API, config options and non-obvious helpers (with `@example` when useful)

**Tests:**

1. Place tests next to the source file as `*.spec.ts`
2. Use `faker` for generated data and `jest-extended` matchers
