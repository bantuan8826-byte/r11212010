// Live regression: seed the non-public probe with a privileged database tool,
// run with TEST_SITE_CONTENT_SECURITY_LIVE=1, then remove the probe.
import { expect, it } from "vitest";

const enabled = process.env["TEST_SITE_CONTENT_SECURITY_LIVE"] === "1";

it.skipIf(!enabled)("visitors cannot read non-public site content", async () => {
  const url = process.env["SUPABASE_URL"];
  const key = process.env["SUPABASE_PUBLISHABLE_KEY"];
  if (!url || !key) throw new Error("Live test configuration missing");
  const response = await fetch(`${url}/rest/v1/site_content?select=key,value`, {
    headers: { apikey: key },
  });
  expect(response.status).toBe(200);
  const rows = await response.json() as { key: string }[];
  expect(rows.every((row) => ["main", "preorder-products"].includes(row.key))).toBe(true);
  const probe = await fetch(`${url}/rest/v1/site_content?select=key&key=eq.security-regression-private-probe`, {
    headers: { apikey: key },
  });
  expect(probe.status).toBe(200);
  expect(await probe.json()).toEqual([]);
});