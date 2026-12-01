import { serializeExpectationForwardSchema, serializeExpectationSchema } from './schema';

describe('Expectations.Utils.Schema.serializeExpectationForwardSchema', () => {
  it('should convert query serializer function to string without schema mutation', () => {
    const serialize = (query: Record<string, unknown>) => Object.keys(query).join(',');
    const schema = { baseUrl: 'http://localhost', options: { query: { serialize, arrayFormat: <const>'repeat' } } };

    const result = serializeExpectationForwardSchema(schema);

    expect(result.options?.query?.serialize).toBe(serialize.toString());
    expect(result.options?.query?.arrayFormat).toBe('repeat');
    expect(schema.options.query.serialize).toBe(serialize);
  });

  it('should return the same schema when serializer is not a function', () => {
    const schema = { baseUrl: 'http://localhost', options: { query: { arrayFormat: <const>'comma' } } };
    expect(serializeExpectationForwardSchema(schema)).toBe(schema);
  });
});

// Test generated using Keploy
it('should serialize $exec functions in the schema', () => {
  const schema = {
    $exec: () => {},
    nested: {
      $exec: () => {},
      $has: {
        $exec: () => {},
      },
    },
  };
  const result = serializeExpectationSchema(schema);
  expect(result.nested.$exec).toBeDefined();
  expect(result.nested.$has.$exec).toBeDefined();
});
