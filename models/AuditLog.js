import mongoose from "mongoose";

const ObjectId = mongoose.Schema.Types.ObjectId;
const schema = new mongoose.Schema(
  {
    organizationId: { type: ObjectId, required: true },
    actorId: ObjectId,
    action: { type: String, required: true },
    targetId: String,
    detail: String,
  },
  { timestamps: { createdAt: true, updatedAt: false }, collection: "auditLogs" }
);
schema.index({ organizationId: 1, createdAt: -1 });
export default (conn) => conn.models.AuditLog || conn.model("AuditLog", schema);
