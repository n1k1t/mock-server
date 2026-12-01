import type { ParsedUrlQueryInput } from 'querystring';
import type { ClientOptions } from 'ws';

export interface IWebSocketConfiguration extends ClientOptions {
  baseURL?: string;
  url?: string;

  signal?: AbortSignal;
  query?: ParsedUrlQueryInput;
  /** Custom serializer of `query` (default `qs.stringify`) */
  serializeQuery?: (query: ParsedUrlQueryInput) => string;

  /** Milliseconds */
  timeout?: number;
}
