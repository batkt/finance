import mongoose from "mongoose";

// Журналын бичилтийн нэг мөр. Transaction дотор хадгалагдана: гүйлгээ ба
// журнал нэг document тул аль нэг нь дутуу хадгалагдах боломжгүй.
// Дүн нь мөнгөөр (төгрөг × 100) илэрхийлсэн бүхэл тоо.
const isAmount = { validator: (v) => Number.isSafeInteger(v) && v >= 0, message: "Дүн буруу" };

export const journalLineSchema = new mongoose.Schema(
  {
    accountCode: { type: String, required: true },
    debit: { type: Number, default: 0, validate: isAmount },
    credit: { type: Number, default: 0, validate: isAmount },
  },
  { _id: false }
);

export function isBalanced(lines) {
  const debit = lines.reduce((s, l) => s + l.debit, 0);
  const credit = lines.reduce((s, l) => s + l.credit, 0);
  return lines.length >= 2 && debit > 0 && debit === credit;
}
