export const SYSTEMS = {
  pos: "POS",
  pharma: "Pharma",
  parkease: "Parkease",
  rently: "Rently",
  turees: "Turees",
  amarhome: "AmarHome",
  general: "Ерөнхий",
  personal: "Хувийн",
};
export const SYSTEM_CODES = Object.keys(SYSTEMS);
export const BUSINESS_SYSTEMS = SYSTEM_CODES.filter((s) => s !== "personal");
