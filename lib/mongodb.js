import { createRequire } from "node:module";
import models from "../models/index.js";

const { db } = createRequire(import.meta.url)("zevbackv2");

// kholboltUusgey нь өгсөн баазын baaziinMedeelel-д бүртгэлтэй БҮХ байгууллагын
// бааз руу холбогддог. Ерөнхий баазыг андуурч заахаас хамгаална.
export function checkUri(uri) {
  if (!uri) throw new Error("MONGODB_URI тохируулаагүй байна");
  const name = uri.match(/^mongodb(?:\+srv)?:\/\/[^/]+\/([^?]+)/)?.[1] || "";
  if (!name.startsWith("zevfinance"))
    throw new Error("MONGODB_URI нь zevfinance нэртэй тусдаа бааз заах ёстой");
}

async function connect() {
  const uri = process.env.MONGODB_URI;
  checkUri(uri);
  await db.kholboltUusgey(null, uri);
  // zevbackv2 холболтын алдааг зөвхөн логлодог тул төлөвийг өөрсдөө шалгана
  const conn = db.getErunkhiiKholbolt().kholbolt;
  if (conn?.readyState !== 1) throw new Error("MongoDB-д холбогдож чадсангүй");
  const m = models(conn);
  // Давхардлын хамгаалалт unique индексээс хамаардаг тул бэлэн болтол хүлээнэ
  await Promise.all(Object.values(m).map((model) => model.init()));
  return m;
}

// Next.js dev дээр модуль дахин ачаалагдахад холболт олшрохоос сэргийлнэ
export function getModels() {
  if (!globalThis.__zevfinance) {
    globalThis.__zevfinance = connect().catch((err) => {
      globalThis.__zevfinance = null;
      throw err;
    });
  }
  return globalThis.__zevfinance;
}
