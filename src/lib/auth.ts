import { createHash, createHmac, timingSafeEqual } from "crypto";
import { cookies } from "next/headers";

export type Scope = "admin" | "stage";

export const SESSION_COOKIES: Record<Scope, string> = {
  admin: "itstv_admin_session",
  stage: "itstv_stage_session",
};
export const SESSION_MAX_AGE = 60 * 60 * 12; // 12 jam

function adminPassword() {
  return process.env.ADMIN_PASSWORD ?? "";
}

/** Password layar panggung. Bila STAGE_PASSWORD kosong, memakai ADMIN_PASSWORD. */
function stagePassword() {
  return process.env.STAGE_PASSWORD || adminPassword();
}

export function isPasswordConfigured() {
  return adminPassword().length > 0;
}

function safeEqual(a: string, b: string) {
  const ha = createHash("sha256").update(a).digest();
  const hb = createHash("sha256").update(b).digest();
  return timingSafeEqual(ha, hb);
}

function matches(input: unknown, password: string) {
  return password.length > 0 && typeof input === "string" && safeEqual(input, password);
}

/** Password admin membuka CMS dan panggung; password panggung hanya membuka panggung. */
export function checkPassword(input: unknown, scope: Scope) {
  if (!isPasswordConfigured()) return false;
  if (matches(input, adminPassword())) return true;
  return scope === "stage" && matches(input, stagePassword());
}

/** Token sesi berubah otomatis jika password diganti. */
export function sessionToken(scope: Scope) {
  const secret = scope === "admin" ? adminPassword() : stagePassword();
  return createHmac("sha256", secret).update(`itstv-debat-${scope}-v1`).digest("hex");
}

async function hasSession(scope: Scope) {
  const value = (await cookies()).get(SESSION_COOKIES[scope])?.value;
  return !!value && safeEqual(value, sessionToken(scope));
}

export async function isAuthenticated() {
  return isPasswordConfigured() && hasSession("admin");
}

/** Panggung terbuka untuk sesi panggung atau sesi admin. */
export async function isStageAuthenticated() {
  if (!isPasswordConfigured()) return false;
  return (await hasSession("stage")) || (await hasSession("admin"));
}
