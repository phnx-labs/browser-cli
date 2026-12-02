export function escapeRegExp(text: string): string {
  return text.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
}

/**
 * `wait --url` and `network body`: text the URL contains, or with `*` a glob, any case.
 * Everything but `*` is literal, so `*?q=1*` and the dots in a host mean themselves.
 */
export function urlMatcher(pattern: string): (url: string) => boolean {
  if (!pattern.includes('*')) return (url) => url.includes(pattern);
  const regex = new RegExp(pattern.split('*').map(escapeRegExp).join('.*'), 'i');
  return (url) => regex.test(url);
}
