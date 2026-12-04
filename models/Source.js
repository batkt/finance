import mongoose from "mongoose";

const ObjectId = mongoose.Schema.Types.ObjectId;
const mappingSchema = new mongoose.Schema(
  { type: { type: String, required: true }, to: { type: String, required: true } }, { _id: false }
);
const daySchema = new mongoose.Schema(
  { date: String, status: String, message: String, income: Number, types: { type: [String], default: undefined } },
  { _id: false }
);
// Эх системээс өөрөө татдаг холболт. Токен шифрлэгдсэн хадгалагдана.
const schema = new mongoose.Schema(
  {
    organizationId: { type: ObjectId, required: true },
    ledgerId: { type: ObjectId, required: true, unique: true },
    tokenEnc: { type: String, required: true, select: false },
    barilgiinId: String, // өгвөл эх систем C1, C2-ын данс, картыг тусад нь нэрлэдэг
    vat: { type: Boolean, required: true },
    mapping: [mappingSchema], // төлбөрийн төрөл → касс, банкны дансны код эсвэл "skip" (орлого биш)
    lastRun: { at: Date, days: [daySchema] },
  },
  { timestamps: true, collection: "sources" }
);
export default (conn) => conn.models.Source || conn.model("Source", schema);
