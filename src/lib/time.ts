// All business times are Sri Lanka time (UTC+05:30, no DST).
// Form/POS inputs arrive as "YYYY-MM-DDTHH:mm" with no zone — treat those as Colombo time.
export function parseSL(v: string | null | undefined): Date {
  const s = String(v ?? "").trim().replace(" ", "T");
  if (!s) return new Date(NaN);
  if (/[zZ]$|[+-]\d{2}:?\d{2}$/.test(s)) return new Date(s);
  const base = s.length === 10 ? `${s}T00:00:00` : s.length === 16 ? `${s}:00` : s;
  return new Date(`${base}+05:30`);
}
export const toIsoSL = (v: string | null | undefined) => { const d = parseSL(v); return Number.isNaN(d.getTime()) ? "" : d.toISOString(); };
