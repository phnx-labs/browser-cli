import { describe, expect, test } from 'bun:test';
import { urlMatcher } from './url-pattern';

describe('urlMatcher', () => {
  test('without * it matches text the URL contains', () => {
    expect(urlMatcher('/api/items')('https://shop.test/api/items?page=2')).toBe(true);
    expect(urlMatcher('/API/items')('https://shop.test/api/items')).toBe(false);
  });

  test('* matches anything, any case, and every other character is literal', () => {
    const query = urlMatcher('*?q=1*');
    expect(query('https://shop.test/search?q=1&sort=new')).toBe(true);
    expect(query('https://shop.test/search?q=10')).toBe(true);
    expect(query('https://shop.test/search')).toBe(false);

    const host = urlMatcher('*example.com/a.b*');
    expect(host('https://EXAMPLE.com/a.b/c')).toBe(true);
    expect(host('https://exampleXcom/aXb')).toBe(false);

    // a lone ( used to throw "missing )"; ? made the h before it optional
    expect(urlMatcher('*/v1/(beta*')('https://api.test/v1/(beta)/items')).toBe(true);
    expect(urlMatcher('*/search?q=1*')('https://shop.test/searcq=1')).toBe(false);
  });
});
