import { describe, expect, it } from "vitest";
import { employeeCredentialsSchema, employeeEmail, loginIdentity } from "@/lib/employee-rules";

describe("owner-issued employee credentials", () => {
  it("employees log in with a username without Gmail registration", () => {
    expect(loginIdentity("Cashier01")).toBe("cashier01@staff.huhu.invalid");
    expect(employeeEmail(" Cashier01 ")).toBe("cashier01@staff.huhu.invalid");
    expect(loginIdentity("owner@example.com")).toBe("owner@example.com");
  });
  it("rejects email usernames and weak passwords", () => {
    expect(employeeCredentialsSchema.safeParse({ username: "person@gmail.com", password: "long-password" }).success).toBe(false);
    expect(employeeCredentialsSchema.safeParse({ username: "cashier01", password: "short" }).success).toBe(false);
  });
});