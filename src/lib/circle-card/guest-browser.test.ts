import { existsSync, readFileSync } from "node:fs";
import { createServer } from "node:http";
import { execFile } from "node:child_process";
import { promisify } from "node:util";
import { it } from "vitest";

const chrome = process.env.CHROME_PATH || "/usr/bin/google-chrome";
it.skipIf(!existsSync(chrome))("previews, reorders, downloads and carries links to signup at four widths", async () => {
  const files = new Map([["index.html","text/html"],["studio.js","text/javascript"],["studio.css","text/css"]]);
  const server = createServer((req, res) => {
    const name = (req.url || "").split("?")[0].split("/").pop() || "";
    const mime = files.get(name);
    if (!mime) { res.writeHead(404).end(); return; }
    res.setHeader("Content-Type", mime + "; charset=utf-8");
    res.end(readFileSync("public/studio/" + name));
  });
  await new Promise<void>(resolve => server.listen(0,"127.0.0.1", resolve));
  try {
    const address = server.address();
    if (!address || typeof address === "string") throw new Error("Local test server unavailable");
    await promisify(execFile)(process.execPath, ["scripts/check-full-circle.mjs"], {
      env: {...process.env, CHROME_PATH: chrome, CIRCLE_TEST_URL: "http://127.0.0.1:" + address.port},
      timeout: 50000
    });
  } finally { server.close(); }
}, 60000);
