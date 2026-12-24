export const cedis = (n: number) =>
  `GH₵\u00a0${n.toLocaleString("en-GH", { minimumFractionDigits: Number.isInteger(n) ? 0 : 2, maximumFractionDigits: 2 })}`;

export const priceLabel = (n: number) => (n === 0 ? "Free" : cedis(n));

/**
 * Digits-only international number, or null if it isn't one.
 * 0244123456 and +233 24 412 3456 both become 233244123456; other countries need + or 00.
 */
export function normalizePhone(raw: string): string | null {
  const intl = /^\s*(\+|00)/.test(raw);
  const digits = raw.replace(/\D/g, "").replace(/^00/, "");
  if (/^0\d{9}$/.test(digits)) return "233" + digits.slice(1);
  if (/^233\d{9}$/.test(digits)) return digits;
  if (intl && !digits.startsWith("233") && /^[1-9]\d{7,14}$/.test(digits)) return digits;
  return null;
}

/** 233244123456 → 024 412 3456 */
export const prettyPhone = (p: string) =>
  /^233\d{9}$/.test(p) ? p.replace(/^233(\d{2})(\d{3})(\d{4})$/, "0$1 $2 $3") : `+${p}`;

export const timeAgo = (iso: string) => {
  const s = Math.max(1, Math.floor((Date.now() - new Date(iso).getTime()) / 1000));
  if (s < 60) return "just now";
  const m = Math.floor(s / 60);
  if (m < 60) return `${m} min ago`;
  const h = Math.floor(m / 60);
  if (h < 24) return `${h} hr ago`;
  const d = Math.floor(h / 24);
  if (d < 7) return d === 1 ? "yesterday" : `${d} days ago`;
  return new Date(iso).toLocaleDateString("en-GB", { day: "numeric", month: "short", year: "numeric" });
};

export const monthYear = (iso: string) => new Date(iso).toLocaleDateString("en-GB", { month: "long", year: "numeric" });
