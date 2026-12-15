import { timingSafeEqual } from "node:crypto";

/** Vercel Cron manda `Authorization: Bearer $CRON_SECRET`. Sin secreto configurado, nadie entra. */
export function cronAutorizado(header: string | null, secreto: string | undefined): boolean {
  if (!secreto || !header) return false;
  const a = Buffer.from(header);
  const b = Buffer.from(`Bearer ${secreto}`);
  return a.length === b.length && timingSafeEqual(a, b);
}
