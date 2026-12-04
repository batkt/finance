import mongoose from "mongoose";

const schema = new mongoose.Schema(
  {
    email: { type: String, required: true, unique: true, lowercase: true, trim: true },
    name: { type: String, required: true },
    passwordHash: { type: String, required: true, select: false },
    failedLogins: { type: Number, default: 0 },
    lockedUntil: Date,
  },
  { timestamps: true, collection: "users" }
);
export default (conn) => conn.models.User || conn.model("User", schema);
