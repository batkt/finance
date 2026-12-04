// sv-SE нь YYYY-MM-DD хэлбэр өгдөг
export const today = () => new Date().toLocaleDateString("sv-SE", { timeZone: "Asia/Ulaanbaatar" });
export const monthStart = () => today().slice(0, 8) + "01";
export const addDays = (date, n) =>
  new Date(Date.parse(date + "T00:00:00Z") + n * 86_400_000).toISOString().slice(0, 10);
export const isDate = (s) => {
  if (!/^\d{4}-\d{2}-\d{2}$/.test(s)) return false;
  const d = new Date(s + "T00:00:00Z");
  return !Number.isNaN(d.getTime()) && d.toISOString().slice(0, 10) === s;
};
