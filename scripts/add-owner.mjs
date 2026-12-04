// ZevTabs admin-аас үүссэн санхүүд эхний эзэмшигч нэмнэ (хэрэглэгч эхлээд бүртгүүлсэн байна):
// node --env-file=.env scripts/add-owner.mjs cadminFinance user@example.com
import { getModels } from "../lib/mongodb.js";

const [baaz, email] = process.argv.slice(2);
if (!baaz || !email) throw new Error("Хэрэглээ: add-owner.mjs <баазын нэр> <имэйл>");
const m = await getModels();
const orgs = await m.Organization.find({ baazKey: baaz.toLowerCase() });
const user = await m.User.findOne({ email: email.toLowerCase() });
if (!user) throw new Error("Хэрэглэгч олдсонгүй");
if (orgs.length !== 1) throw new Error(`Тохирох байгууллага: ${orgs.length}`);
await m.Organization.updateOne(
  { _id: orgs[0]._id, "members.userId": { $ne: user._id } },
  { $push: { members: { userId: user._id, role: "owner" } } }
);
console.log("Эзэмшигч нэмлээ:", orgs[0].name);
process.exit(0);
