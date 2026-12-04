import mongoose from "mongoose";
import { journalLineSchema, isBalanced } from "./JournalEntry.js";
import { TYPES } from "../lib/finance/journal.js";

const ObjectId = mongoose.Schema.Types.ObjectId;

// Гүйлгээг засахгүй. Буруу бол хүчингүй болгоод шинээр бүртгэнэ.
const schema = new mongoose.Schema(
  {
    organizationId: { type: ObjectId, required: true },
    ledgerId: { type: ObjectId, required: true },
    eventId: { type: String, required: true },
    fingerprint: { type: String, required: true },
    source: { type: String, enum: ["manual", "integration"], required: true },
    date: { type: String, required: true, match: /^\d{4}-\d{2}-\d{2}$/ }, // Улаанбаатарын огноо
    type: { type: String, enum: Object.keys(TYPES), required: true },
    amount: { type: Number, required: true, min: 1 },
    counterparty: String,
    description: String,
    lines: {
      type: [journalLineSchema],
      validate: { validator: isBalanced, message: "Дебит, кредит тэнцэхгүй байна" },
    },
    status: { type: String, enum: ["posted", "void"], default: "posted" },
    createdBy: ObjectId, // интеграцийн бол токены id
    voidedAt: Date,
    voidedBy: ObjectId,
    voidReason: String,
  },
  { timestamps: true, collection: "transactions" }
);
// Давхар бүртгэлээс хамгаалах үндсэн баталгаа
schema.index({ ledgerId: 1, eventId: 1 }, { unique: true });
schema.index({ organizationId: 1, date: -1, _id: -1 });
schema.index({ ledgerId: 1, date: -1, _id: -1 });
export default (conn) => conn.models.Transaction || conn.model("Transaction", schema);
