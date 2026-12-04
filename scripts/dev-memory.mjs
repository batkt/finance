// MongoDB суулгаагүй машин дээр турших: өгөгдөл хаахад устана.
import { spawn } from "node:child_process";
import { randomBytes } from "node:crypto";
import { MongoMemoryServer } from "mongodb-memory-server";

const server = await MongoMemoryServer.create();
const next = spawn(process.execPath, ["node_modules/next/dist/bin/next", "dev", ...process.argv.slice(2)], {
  stdio: "inherit",
  env: {
    ...process.env,
    MONGODB_URI: server.getUri("zevfinance_dev"),
    JWT_SECRET: randomBytes(32).toString("hex"),
    ALLOW_REGISTRATION: "true",
  },
});
next.on("exit", async (code) => {
  await server.stop();
  process.exit(code ?? 0);
});
