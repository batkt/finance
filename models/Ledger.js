import mongoose from "mongoose";
import { SYSTEM_CODES } from "../lib/finance/systems.js";

// Нэг байгууллагын нэг эх системийн дэвтэр
const schema = new mongoose.Schema(
  {
    organizationId: { type: mongoose.Schema.Types.ObjectId, required: true },
    system: { type: String, enum: SYSTEM_CODES, required: true },
    name: { type: String, required: true },
  },
  { timestamps: true, collection: "ledgers" }
);
schema.index({ organizationId: 1, system: 1 }, { unique: true });
export default (conn) => conn.models.Ledger || conn.model("Ledger", schema);
