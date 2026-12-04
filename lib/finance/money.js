// Бутархайн алдаанаас сэргийлж бааз дотор мөнгөөр (бүхэл тоо) хадгална.
export const toMinor = (tugrik) => Math.round(tugrik * 100);
export const toTugrik = (minor) => minor / 100;

// Turees-ийн стандарт: дүн үргэлж 2 оронтой (1,500.00)
export const formatMoney = (minor) =>
  (minor < 0 ? "−" : "") +
  (Math.abs(minor) / 100).toLocaleString("en-US", {
    minimumFractionDigits: 2,
    maximumFractionDigits: 2,
  });

/** Графикийн тэнхлэгт: 1250000 → "1.3 сая", 45000 → "45 мян" */
export function formatCompact(minor) {
  const v = Math.abs(minor) / 100;
  const sign = minor < 0 ? "−" : "";
  const fmt = (x, unit) => `${sign}${Number(x.toFixed(x < 10 ? 1 : 0))} ${unit}`;
  if (v >= 1e9) return fmt(v / 1e9, "тэрбум");
  if (v >= 1e6) return fmt(v / 1e6, "сая");
  if (v >= 1e3) return fmt(v / 1e3, "мян");
  return sign + String(Math.round(v));
}
