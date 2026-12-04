import mongoose from "mongoose";

export const ROLES = ["owner", "accountant", "viewer"];

const schema = new mongoose.Schema(
  {
    name: { type: String, required: true },
    active: { type: Boolean, default: true },
    // ZevTabs admin-аас асаасан санхүү: өөрийн бааз, түүний сервер (lib/tenant.js)
    baaz: String,
    baazKey: String,
    server: String,
    register: String,
    zevtabsIds: { type: [String], default: undefined },
    type: { type: String, enum: ["personal", "business"], required: true },
    members: [
      {
        _id: false,
        userId: { type: mongoose.Schema.Types.ObjectId, required: true },
        role: { type: String, enum: ROLES, required: true },
      },
    ],
  },
  { timestamps: true, collection: "organizations" }
);
schema.index({ "members.userId": 1 });
schema.index({ zevtabsIds: 1 }, { sparse: true });
schema.index({ server: 1, baazKey: 1 }, { unique: true, partialFilterExpression: { baazKey: { $exists: true } } });
export default (conn) => conn.models.Organization || conn.model("Organization", schema);
