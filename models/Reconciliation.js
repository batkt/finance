import mongoose from "mongoose";

const ObjectId = mongoose.Schema.Types.ObjectId;
// Эх системийн мэдүүлсэн нийт дүн. Зөрүүг харах бүрт шинээр тооцно.
const schema = new mongoose.Schema(
  {
    organizationId: { type: ObjectId, required: true },
    ledgerId: { type: ObjectId, required: true },
    from: { type: String, required: true },
    to: { type: String, required: true },
    income: { type: Number, required: true },
    expense: { type: Number, required: true },
    count: { type: Number, required: true },
  },
  { timestamps: true, collection: "reconciliations" }
);
schema.index({ ledgerId: 1, from: 1, to: 1 }, { unique: true });
schema.index({ organizationId: 1, to: -1 });
export default (conn) => conn.models.Reconciliation || conn.model("Reconciliation", schema);
