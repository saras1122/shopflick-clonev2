/**
 * Where to go after sign-in (F1-AC15). Only a same-origin relative path is allowed, so
 * `?next=` cannot send the user to another site (`//evil.com`, `https://…`, `/\evil`).
 */
export function safeNext(next: string | null | undefined): string {
  if (!next || !next.startsWith("/")) return "/";
  if (next.startsWith("//") || next.startsWith("/\\")) return "/";
  if (/[\u0000-\u001f\u007f]/.test(next)) return "/";
  return next;
}
