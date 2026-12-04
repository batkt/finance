import { AppError } from "../errors.js";
import { MONEY_ROLES } from "./chart.js";

// Тал бүр: money = касс/банк, settle = касс/банк эсвэл зээлээр (авлага, өглөг),
// category = хэрэглэгчийн сонгосон ангилал, бусад нь дансны үүрэг.
export const TYPES = {
  income: { label: "Орлого", debit: "settle", credit: "category", category: "income", credited: "receivable" },
  expense: { label: "Зарлага", debit: "category", credit: "settle", category: "expense", credited: "payable" },
  income_refund: { label: "Орлогын буцаалт", debit: "category", credit: "settle", category: "income", credited: "receivable" },
  receivable_payment: { label: "Авлага төлөгдсөн", debit: "money", credit: "receivable" },
  payable_payment: { label: "Өглөг төлсөн", debit: "payable", credit: "money" },
  vat_payment: { label: "НӨАТ төлсөн", debit: "vat", credit: "money" },
  transfer: { label: "Данс хооронд", debit: "target", credit: "money" },
  asset_purchase: { label: "Үндсэн хөрөнгө авсан", debit: "fixed", credit: "money" },
  loan_received: { label: "Зээл авсан", debit: "money", credit: "loan" },
  loan_repaid: { label: "Зээл төлсөн", debit: "loan", credit: "money" },
  capital: { label: "Хөрөнгө оруулсан", debit: "money", credit: "capital" },
  drawing: { label: "Эзэмшигч авсан", debit: "drawing", credit: "money" },
  opening_money: { label: "Эхний үлдэгдэл: мөнгө", debit: "money", credit: "opening" },
  opening_receivable: { label: "Эхний үлдэгдэл: авлага", debit: "receivable", credit: "opening" },
  opening_payable: { label: "Эхний үлдэгдэл: өглөг", debit: "opening", credit: "payable" },
  opening_fixed: { label: "Эхний үлдэгдэл: үндсэн хөрөнгө", debit: "fixed", credit: "opening" },
  opening_loan: { label: "Эхний үлдэгдэл: зээл", debit: "opening", credit: "loan" },
};

const DEFAULT_CATEGORY = { income: "4000", expense: "6000" };
const MONEY_OF_METHOD = { cash: "1010", bank: "1020", card: "1020", qpay: "1020" };

export function buildLines(tx, accounts) {
  const spec = TYPES[tx.type];
  const find = (code, roles, what) => {
    const account = accounts.find((a) => a.code === code);
    if (!account || !roles.includes(account.role)) throw new AppError(400, `${what} буруу байна: ${code}`);
    return account.code;
  };
  const money = () => find(tx.moneyAccount || MONEY_OF_METHOD[tx.paymentMethod], MONEY_ROLES, "Касс, банкны данс");
  const byRole = (role) => {
    const account = accounts.find((a) => a.role === role);
    if (!account) throw new AppError(400, "Энэ гүйлгээнд шаардлагатай данс дансны төлөвлөгөөнд алга");
    return account.code;
  };

  const resolve = (side) => {
    if (side === "category") return find(tx.category || DEFAULT_CATEGORY[spec.category], [spec.category], "Ангилал");
    if (side === "settle") return tx.paymentMethod === "credit" ? byRole(spec.credited) : money();
    if (side === "money") return money();
    if (side === "target") return find(tx.targetAccount, MONEY_ROLES, "Хүлээн авах данс");
    return byRole(side);
  };

  const debit = resolve(spec.debit);
  const credit = resolve(spec.credit);
  if (debit === credit) throw new AppError(400, "Нэг данс руу өөр рүү нь шилжүүлэх боломжгүй");
  const roles = accounts.filter((a) => a.code === debit || a.code === credit).map((a) => a.role);
  if (roles.some((r) => r === "receivable" || r === "payable") && !tx.counterparty)
    throw new AppError(400, "Авлага, өглөгт харилцагчийн нэр заавал хэрэгтэй");

  // Дүнд багтсан НӨАТ (зөвхөн орлогод): орлого биш, улсад төлөх өглөг
  const vat = tx.type === "income" ? tx.vat || 0 : 0;
  return [
    { accountCode: debit, debit: tx.amount, credit: 0 },
    { accountCode: credit, debit: 0, credit: tx.amount - vat },
    ...(vat ? [{ accountCode: byRole("vat"), debit: 0, credit: vat }] : []),
  ];
}
