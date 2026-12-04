import mongoose from "mongoose";

const ObjectId = mongoose.Schema.Types.ObjectId;
// ZevTabs admin-ийн «Нэвтрэх»: 60 секунд хүчинтэй, нэг удаагийн код. Кодыг өөрийг нь биш hash-ийг хадгална.
const schema = new mongoose.Schema(
  {
    hash: { type: String, required: true, unique: true },
    organizationId: { type: ObjectId, required: true },
    userId: { type: ObjectId, required: true },
    expiresAt: { type: Date, required: true },
  },
  { collection: "loginCodes" }
);
schema.index({ expiresAt: 1 }, { expireAfterSeconds: 0 });
export default (conn) => conn.models.LoginCode || conn.model("LoginCode", schema);
