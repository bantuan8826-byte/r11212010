// Live authorization regression tests. Run with a minted owner session in the sandbox.
import { readFileSync } from "node:fs";
import { homedir } from "node:os";
import { describe, expect, it } from "vitest";

const url = process.env["SUPABASE_URL"];
const key = process.env["SUPABASE_PUBLISHABLE_KEY"];
const enabled = process.env["TEST_ADMIN_SECURITY_LIVE"] === "1";

describe.skipIf(!enabled)("main account security permissions", () => {
  const session = enabled ? JSON.parse(readFileSync(`${homedir()}/.cache/lovable-auth/session.json`, "utf8")).session : null;
  async function rpc(name: string, args = {}, authenticated = true) {
    if (!url || !key || !session) throw new Error("Live test configuration missing");
    const headers: Record<string, string> = { apikey: key, "Content-Type": "application/json" };
    if (authenticated) headers["Authorization"] = `Bearer ${session.access_token}`;
    return fetch(`${url}/rest/v1/rpc/${name}`, { method: "POST", headers, body: JSON.stringify(args) });
  }

  it("the main account can access security settings", async () => {
    const owner = await rpc("is_store_owner");
    expect(owner.status).toBe(200);
    expect(await owner.json()).toBe(true);
    expect((await rpc("admin_capacity_status")).status).toBe(200);
  });
  it("unprivileged callers cannot access security or change admins", async () => {
    expect((await rpc("admin_capacity_status", {}, false)).ok).toBe(false);
    expect((await rpc("set_store_admin", { target_user_id: session.user.id, grant_admin: false }, false)).ok).toBe(false);
  });
  it("the main account cannot accidentally revoke its own access", async () => {
    const result = await rpc("set_store_admin", { target_user_id: session.user.id, grant_admin: false });
    expect(result.ok).toBe(false);
    expect((await result.json()).message).toContain("Cannot change main account");
  });
  it("unconfirmed accounts cannot be granted admin", async () => {
    const list = await rpc("list_store_accounts");
    const accounts = await list.json() as { id: string; confirmed: boolean; isOwner: boolean }[];
    const target = accounts.find((account) => !account.confirmed && !account.isOwner);
    if (!target) throw new Error("Unconfirmed regression account missing");
    const result = await rpc("set_store_admin", { target_user_id: target.id, grant_admin: true });
    expect(result.ok).toBe(false);
    expect((await result.json()).message).toContain("Email confirmation required");
  });
});