import { spawnSync } from "node:child_process";
if (!process.env.TEST_URL)
  throw Error("Set TEST_URL to an approved local or preview deployment");
let failed = false;
for (const [file, env] of [
  ["camera.mjs", { HOME_SCAN: "1" }],
  ["camera.mjs", { HOME_SCAN: "" }],
  ["details.mjs", {}],
  ["kendras.mjs", {}],
  ["pharmacies.mjs", {}],
  ["map.mjs", { MOCK_ROUTES: "1" }],
  ["layout.mjs", {}],
  ["localization.mjs", {}],
]) {
  const result = spawnSync(process.execPath, ["tests/" + file], {
    stdio: "inherit",
    env: { ...process.env, ...env },
  });
  if (result.status !== 0) {
    failed = true;
    console.error(file, "failed");
  }
}

if (failed) process.exit(1);
