import { createRequire } from "node:module";
import { tenantModels } from "../models/index.js";
import { AppError } from "./errors.js";

const { db } = createRequire(import.meta.url)("zevbackv2");

/** cadmin → cadminFinance, cadminFsm → cadminFinance */
export const financeBaaz = (baaziinNer) => baaziinNer.replace(/(fsm|finance)$/i, "") + "Finance";

export function serverUri(server) {
  const name = `FINANCE_SERVER_${server.toUpperCase()}`;
  const uri = process.env[name];
  if (!uri) throw new AppError(503, `${name} тохируулаагүй байна`);
  return uri;
}

/** Байгууллагын өөрийн бааз руу чиглэсэн models */
export async function connectTenant(m, org) {
  if (!org.baaz) return m;
  const base = await db.suuriKholbolt(serverUri(org.server));
  const conn = base.useDb(org.baaz, { useCache: true });
  const models = tenantModels(conn);
  try {
    await Promise.all(Object.values(models).map((model) => model.init())); // unique индекс бэлэн болтол
  } catch (err) {
    // init() алдаагаа санадаг тул дараагийн хүсэлт шинээр оролдоно
    for (const name of Object.keys(models)) if (conn.models[name]) conn.deleteModel(name);
    throw err;
  }
  return { ...m, ...models };
}

/** Санхүүгийн үйлчилгээ бүр үүгээр эхэлнэ: зөв бааз, идэвхтэй эсэх нэг дор шалгагдана */
export async function tenantOf(m, organizationId) {
  const org = await m.Organization.findById(organizationId).lean();
  if (!org) throw new AppError(404, "Байгууллага олдсонгүй");
  if (org.active === false) throw new AppError(403, "Байгууллагын санхүү идэвхгүй байна");
  return connectTenant(m, org);
}
