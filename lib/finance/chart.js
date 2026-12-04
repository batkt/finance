export const KINDS = ["asset", "liability", "equity", "income", "expense"];
export const ROLES = [
  "cash", "bank", "receivable", "fixed",
  "payable", "vat", "loan",
  "capital", "drawing", "opening",
  "income", "expense",
];
export const MONEY_ROLES = ["cash", "bank"];

// Дансны шинж чанар нь үүргээсээ хамаарна
export const KIND_OF_ROLE = {
  cash: "asset", bank: "asset", receivable: "asset", fixed: "asset",
  payable: "liability", vat: "liability", loan: "liability",
  capital: "equity", drawing: "equity", opening: "equity",
  income: "income", expense: "expense",
};
// Хэрэглэгч өөрөө нэмж болох дансны төрөл
export const CUSTOM_ROLES = { cash: "Касс", bank: "Банк", income: "Орлогын ангилал", expense: "Зардлын ангилал" };

const COMMON = [
  ["1010", "Касс", "cash"],
  ["1020", "Банк", "bank"],
  ["1200", "Авлага", "receivable"],
  ["1500", "Үндсэн хөрөнгө", "fixed"],
  ["2100", "Өглөг", "payable"],
  ["2500", "Зээл", "loan"],
];
export const VAT_ACCOUNT = ["2200", "НӨАТ өглөг", "vat"];
const BUSINESS = [
  VAT_ACCOUNT,
  ["3100", "Эзэмшигчийн оруулсан хөрөнгө", "capital"],
  ["3200", "Эзэмшигчид олгосон", "drawing"],
  ["3900", "Эхний үлдэгдлийн өмч", "opening"],
  ["4000", "Борлуулалт, үйлчилгээний орлого", "income"],
  ["4900", "Бусад орлого", "income"],
  ["6000", "Бусад зардал", "expense"],
  ["6010", "Бараа, материал", "expense"],
  ["6020", "Цалин", "expense"],
  ["6030", "Түрээс", "expense"],
  ["6040", "Ашиглалтын зардал", "expense"],
  ["6050", "Татвар, шимтгэл", "expense"],
];
const PERSONAL = [
  ["3100", "Хувийн хөрөнгө нэмэлт", "capital"],
  ["3200", "Хувийн хөрөнгө хасалт", "drawing"],
  ["3900", "Эхний үлдэгдлийн өмч", "opening"],
  ["4000", "Цалин, орлого", "income"],
  ["4900", "Бусад орлого", "income"],
  ["6000", "Бусад зарлага", "expense"],
  ["6010", "Хүнс", "expense"],
  ["6020", "Гэр, байр", "expense"],
  ["6030", "Унаа, тээвэр", "expense"],
  ["6040", "Эрүүл мэнд, боловсрол", "expense"],
];

export function defaultChart(type) {
  return [...COMMON, ...(type === "personal" ? PERSONAL : BUSINESS)].map(([code, name, role]) => ({
    code, name, role, kind: KIND_OF_ROLE[role],
  }));
}
