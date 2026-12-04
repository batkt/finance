import { createRequire } from "node:module";
import { MongoMemoryServer } from "mongodb-memory-server";
import { getModels } from "../lib/mongodb.js";

const { db } = createRequire(import.meta.url)("zevbackv2");

export async function start() {
  const server = await MongoMemoryServer.create();
  process.env.MONGODB_URI = server.getUri("zevfinance_test");
  process.env.FINANCE_SERVER_TUREES = server.getUri();
  process.env.FINANCE_SERVER_FINANCE = server.getUri();
  process.env.PROVISION_KEY = "p".repeat(40);
  process.env.ENCRYPTION_KEY = "e".repeat(40);
  process.env.TUREES_API_URL = "http://turees.test/api";
  process.env.JWT_SECRET = "t".repeat(40);
  process.env.ALLOW_REGISTRATION = "true";
  const m = await getModels();
  return {
    m,
    stop: async () => {
      const tenants = await Promise.all(db.suuriKholboltuud.values());
      await Promise.all([m.User.db, ...tenants].map((conn) => conn.close()));
      await server.stop();
    },
  };
}
