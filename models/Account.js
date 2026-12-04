import mongoose from "mongoose";
import { KINDS, ROLES } from "../lib/finance/chart.js";

const schema = new mongoose.Schema(
  {
    organizationId: { type: mongoose.Schema.Types.ObjectId, required: true },
    code: { type: String, required: true },
    name: { type: String, required: true },
    kind: { type: String, enum: KINDS, required: true },
    // Данс ямар үүрэгтэй вэ: бэлэн, банк, авлага г.м. (chart.js)
    role: { type: String, enum: ROLES, required: true },
  },
  { timestamps: true, collection: "accounts" }
);
schema.index({ organizationId: 1, code: 1 }, { unique: true });
export default (conn) => conn.models.Account || conn.model("Account", schema);
