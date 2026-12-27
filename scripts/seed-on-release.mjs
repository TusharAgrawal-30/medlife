// Opt-in only for a single production release. No recurring imports on rebuild.
import { execFileSync } from "node:child_process";
if (
  process.env.VERCEL_ENV === "production" &&
  process.env.MEDLIFE_SEED_RELEASE === "coverage-v1"
) {
  execFileSync(
    process.execPath,
    ["--import", "tsx", "scripts/india.ts", "--apply", "--records-only"],
    { stdio: "inherit" },
  );
}
