export function escapeRegExp(text: string): string {
  return text.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
}

export function urlMatcher(pattern: string): (url: string) => boolean {
  if (!pattern.includes('*')) return (url) => url.includes(pattern);
  const regex = new RegExp(pattern.split('*').map(escapeRegExp).join('.*'), 'i');
  return (url) => regex.test(url);
}
