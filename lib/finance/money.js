// Бутархайн алдаанаас сэргийлж бааз дотор мөнгөөр (бүхэл тоо) хадгална.
export const toMinor = (tugrik) => Math.round(tugrik * 100);
export const toTugrik = (minor) => minor / 100;

export const formatMoney = (minor) =>
  (minor < 0 ? "−" : "") +
  (Math.abs(minor) / 100).toLocaleString("en-US", {
    minimumFractionDigits: minor % 100 ? 2 : 0,
    maximumFractionDigits: 2,
  });
