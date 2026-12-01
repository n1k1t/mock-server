import qs from 'qs';
import _ from 'lodash';

import type { IExpectationSchemaForwardQuery } from '../../expectations';
import type { TFunction } from '../../../types';

export type TQuerySerializer = TFunction<string, [Record<string, unknown>]>;

/**
 * Compiles serializer of forwarded query by `options.query` of the forward schema.
 * Returns `null` if options are not provided to keep a default serializer of a transport
 */
export const compileQuerySerializer = (options?: IExpectationSchemaForwardQuery): TQuerySerializer | null => {
  if (!options || _.isEmpty(options)) {
    return null;
  }

  if (options.serialize) {
    return typeof options.serialize === 'function'
      ? options.serialize
      : <TQuerySerializer>Function(`return (${options.serialize})`)();
  }

  const stringifyOptions = _.omit(options, ['serialize']);
  return (query) => qs.stringify(query, stringifyOptions);
};
