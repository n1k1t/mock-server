import _ from 'lodash';

import { XMLBuilder, XMLParser } from 'fast-xml-parser';

import { TRequestPayloadType } from '../types';
import { parseJsonSafe } from '../../utils';

export * from './validation';
export * from './query';
export * from './rx';

const xmlBuilder = new XMLBuilder({ ignoreAttributes: false });
const xmlParser = new XMLParser({ ignoreAttributes: false });

/** Parses any payload into `type` and `data` */
export const parsePayload = (payload: unknown, expected?: TRequestPayloadType): {
  type: TRequestPayloadType;
  data?: unknown;
} => {
  // `binary` is only a hint for raw bytes: values set by expectations (objects, strings, etc.)
  // must be parsed as usual, otherwise they are dropped from the payload
  if (expected === 'binary' && (payload === undefined || payload instanceof Buffer)) {
    return {
      type: 'binary',
    };
  }

  if (payload instanceof Buffer || typeof payload === 'string') {
    if (expected === 'xml') {
      return {
        type: 'xml',
        data: xmlParser.parse(payload) ?? undefined,
      };
    }

    const serialized = payload.toString();
    const parsed = parseJsonSafe(serialized);

    if (parsed.status === 'OK') {
      return {
        type: _.isObject(parsed.result) ? 'json' : 'plain',
        data: parsed.result,
      };
    }

    return {
      type: 'plain',
      data: serialized,
    };
  }

  if (_.isObject(payload)) {
    return {
      type: expected === 'xml' ? 'xml' : 'json',
      data: payload,
    };
  }

  return {
    type: 'plain',
    data: payload,
  };
}

/** Serializes any payload into `Buffer` by provided `type` */
export const serializePayload = (type: TRequestPayloadType, payload: unknown): Buffer | null => {
  switch(type) {
    case 'binary': return null;
    case 'plain': return Buffer.from(String(payload ?? ''));
    case 'json': return Buffer.from(JSON.stringify(payload) ?? '');
    case 'xml': return Buffer.from(xmlBuilder.build(payload ?? {}) ?? '');
  }
}
