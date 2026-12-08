/** Where to go after log in or sign up. Only paths inside the merchant app or an invite link. */
export function safeNext(next: string | null | undefined): string | null {
  if (!next || !next.startsWith('/') || next.startsWith('//') || next.includes('\\')) return null;
  if (next === '/app' || next.startsWith('/app/') || next.startsWith('/app?') || /^\/invite\/[^/?#]+$/.test(next)) return next;
  return null;
}
