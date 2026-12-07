/** Only paths on this site, so a ?next= link can't bounce someone to another domain. */
export function safeNext(next: unknown): string {
  if (typeof next !== "string" || next === "/" || !next.startsWith("/") || next.startsWith("//")) return "/app";

  const base = "https://kalupi.invalid";
  return URL.parse(next, base)?.origin === base ? next : "/app";
}
