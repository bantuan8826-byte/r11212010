import { z } from "zod";

export const employeeUsernameSchema = z.string().trim().toLowerCase().regex(/^[a-z0-9][a-z0-9._-]{2,31}$/, "帳號需為 3–32 個英文字母、數字、點、底線或連字號。");
export const employeeCredentialsSchema = z.object({ username: employeeUsernameSchema, password: z.string().min(8, "密碼至少需要 8 個字元。").max(128) });
export function employeeEmail(username: string) { return `${employeeUsernameSchema.parse(username)}@staff.huhu.invalid`; }
export function loginIdentity(value: string) { return value.includes("@") ? value.trim() : employeeEmail(value); }