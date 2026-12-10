import { createHash, createHmac, timingSafeEqual } from "crypto";
import { cookies } from "next/headers";

export const SESSION_COOKIE = "itstv_admin_session";
export const SESSION_MAX_AGE = 60 * 60 * 12; // 12 jam

function adminPassword() {
  return process.env.ADMIN_PASSWORD ?? "";
}

export function isPasswordConfigured() {
  return adminPassword().length > 0;
}

function safeEqual(a: string, b: string) {
  const ha = createHash("sha256").update(a).digest();
  const hb = createHash("sha256").update(b).digest();
  return timingSafeEqual(ha, hb);
}

export function checkPassword(input: unknown) {
  return isPasswordConfigured() && typeof input === "string" && safeEqual(input, adminPassword());
}

/** Token sesi berubah otomatis jika ADMIN_PASSWORD diganti. */
export function sessionToken() {
  return createHmac("sha256", adminPassword()).update("itstv-debat-admin-v1").digest("hex");
}

export async function isAuthenticated() {
  if (!isPasswordConfigured()) return false;
  const value = (await cookies()).get(SESSION_COOKIE)?.value;
  return !!value && safeEqual(value, sessionToken());
}
