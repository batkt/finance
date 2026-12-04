import mongoose from "mongoose";

const ObjectId = mongoose.Schema.Types.ObjectId;
// Токены зөвхөн SHA-256 хэшийг хадгална
const schema = new mongoose.Schema(
  {
    organizationId: { type: ObjectId, required: true, index: true },
    ledgerId: { type: ObjectId, required: true },
    hash: { type: String, required: true, unique: true, select: false },
    createdBy: ObjectId,
    revokedAt: Date,
  },
  { timestamps: true, collection: "integrationTokens" }
);
export default (conn) => conn.models.IntegrationToken || conn.model("IntegrationToken", schema);
