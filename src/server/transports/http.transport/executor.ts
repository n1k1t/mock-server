import axios, { AxiosError, AxiosRequestConfig, AxiosResponse } from 'axios';
import _ from 'lodash';

import { HttpsProxyAgent } from 'https-proxy-agent';
import { decodeBuffer } from 'http-encoding';

import type { Expectation, IExpectationSchemaForward } from '../../../expectations';
import type { HttpRequestContext } from './context';

import { formatHeaders } from '../../../utils';
import { compileQuerySerializer, parsePayload } from '../../utils';
import { Logger } from '../../../logger';
import {
  definePayloadType,
  Executor,
  ExecutorManualError,
  IRequestContextOutgoing,
  IRequestContextIncoming,
  IExecutorExecOptions,
  IRequestContextForwarded,
} from '../../models';

const logger = Logger.build('Transports.Http.Executor');

export class HttpExecutor extends Executor<HttpRequestContext> {
  public async exec(context: HttpRequestContext, options?: IExecutorExecOptions): Promise<HttpRequestContext> {
    await super.exec(context, options).catch((error) => {
      if (error instanceof ExecutorManualError && error.is('ECONNABORTED')) {
        return context.request.socket.destroy();
      }

      logger.error('Got unexpected error while execution', error?.stack ?? error);
    });

    return context.complete();
  }

  public async match(context: HttpRequestContext): Promise<Expectation | null> {
    const expectation = await context.provider.storages.expectations.match(context.snapshot);

    if (!expectation && context.is(['handling'])) {
      context.assign({
        outgoing: await this.reply(context, {
          type: 'plain',
          status: 404,

          headers: {
            'content-type': 'text/plain',
          },

          raw: {
            data: Buffer.from('Expectation was not found'),
          },
        }),
      });

      return null;
    }

    return expectation;
  }

  public async forward(
    context: HttpRequestContext,
    incoming: IRequestContextIncoming,
    schema: IExpectationSchemaForward
  ): Promise<IRequestContextForwarded> {
    const configuration = await this
      .compileForwardingConfiguration(context, incoming, schema)
      .catch((error) => {
        context.snapshot.assign({
          error: { code: 'UNKNOWN', message: error?.message ?? 'Unknown' },
          outgoing: { type: 'plain', status: 502, headers: {}, raw: {} },
        });

        logger.error('Got error while execution [compileForwardingConfiguration] method', error?.stack ?? error);
        throw error;
      });

    const response = await axios
      .request<Buffer>(configuration)
      .catch(async (error: AxiosError<Buffer>): Promise<AxiosResponse<Buffer>> => {
        if (!error.response) {
          context.snapshot.assign({
            error: _.pick(error, ['message', 'code']),
            outgoing: { type: 'plain', status: 502, headers: {}, raw: {} },
          });

          logger.error('Got error while forwaring', error?.stack ?? error);
          throw error;
        }

        return error.response;
      });

    if (response.headers['content-encoding']) {
      response.data = await decodeBuffer(response.data, response.headers['content-encoding']);
    }

    const parsed = response.data?.length
      ? parsePayload(response.data, definePayloadType(response.headers) ?? 'binary')
      : null;

    return {
      schema,
      incoming,

      outgoing: {
        type: 'binary',

        status: response.status,
        headers: _.omit(response.headers, ['content-encoding']),

        raw: {
          data: response.data,
        },

        ...(parsed && {
          type: parsed.type,
          data: parsed.data,
        }),
      },
    };
  }

  public async reply(
    context: HttpRequestContext,
    outgoing: IRequestContextOutgoing
  ): Promise<IRequestContextOutgoing> {
    outgoing.headers = _.omitBy(
      Object.assign(_.omit(outgoing.headers, ['transfer-encoding']), {
        'content-type': outgoing.headers['content-type'] ?? (
          outgoing.type === 'json'
            ? 'application/json'
            : outgoing.type === 'xml'
              ? 'application/xml'
              : undefined
        ),

        ...(outgoing.raw.data && { 'content-length': String(outgoing.raw.data.length) }),
      }),
      _.isNil
    );

    context.response.writeHead(outgoing.status, outgoing.headers);
    context.response.write(outgoing.raw.data ?? Buffer.from(''));
    context.response.end();

    return outgoing;
  }

  /** Compiles Axios request configuration to forward */
  protected async compileForwardingConfiguration(
    context: HttpRequestContext,
    incoming: IRequestContextIncoming,
    schema: IExpectationSchemaForward
  ): Promise<AxiosRequestConfig> {
    const url = new URL(schema.url ?? incoming.path, schema.baseUrl);
    const isSecured = url.protocol.includes('https');

    const serializeQuery = compileQuerySerializer(schema.options?.query);

    return {
      timeout: schema.timeout ?? 30000,
      method: incoming.method,

      headers: formatHeaders(
        Object.assign(incoming.headers, {
          connection: 'close',

          ...(schema.options?.overrideHost !== false && { host: url.host }),
          ...(incoming.raw.data && { 'content-length': String(incoming.raw.data.length) }),
        })
      ),

      ...(schema.url && { url: schema.url }),
      ...(schema.baseUrl && { baseURL: schema.baseUrl, url: incoming.path }),

      responseType: 'arraybuffer',

      params: context.incoming.query,
      data: incoming.raw.data,

      ...(serializeQuery && { paramsSerializer: serializeQuery }),

      ...((schema.proxy && !isSecured) && { proxy: schema.proxy }),
      ...((schema.proxy && isSecured) && {
        httpsAgent: new HttpsProxyAgent(`http://${schema.proxy.host}:${schema.proxy.port}`),
      }),
    };
  }
}
