import { compileQuerySerializer } from './query';

describe('Server.Utils.Query.compileQuerySerializer', () => {
  it('should return null when options are not provided', () => {
    expect(compileQuerySerializer()).toBeNull();
    expect(compileQuerySerializer({})).toBeNull();
  });

  it('should serialize query by qs options', () => {
    const serialize = compileQuerySerializer({ arrayFormat: 'repeat' });
    expect(serialize?.({ a: [1, 2], b: 'c' })).toBe('a=1&a=2&b=c');
  });

  it('should serialize nested objects with dots', () => {
    const serialize = compileQuerySerializer({ allowDots: true, encode: false });
    expect(serialize?.({ a: { b: 1 } })).toBe('a.b=1');
  });

  it('should use provided serializer function', () => {
    const serialize = compileQuerySerializer({
      arrayFormat: 'repeat',
      serialize: (query) => Object.keys(query).join('|'),
    });

    expect(serialize?.({ a: 1, b: 2 })).toBe('a|b');
  });

  it('should compile serializer from a function source', () => {
    const serialize = compileQuerySerializer({
      serialize: ((query: Record<string, unknown>) => `custom=${Object.keys(query).length}`).toString(),
    });

    expect(serialize?.({ a: 1, b: 2 })).toBe('custom=2');
  });
});
