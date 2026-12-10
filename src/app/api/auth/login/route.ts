import {
  checkPassword,
  isPasswordConfigured,
  SESSION_COOKIE,
  SESSION_MAX_AGE,
  sessionToken,
} from "@/lib/auth";
import { json, readBody } from "@/lib/api";

export async function POST(req: Request) {
  if (!isPasswordConfigured()) {
    return json({ error: "ADMIN_PASSWORD belum diatur di file .env." }, 500);
  }
  const { password } = await readBody(req);
  if (!checkPassword(password)) {
    return json({ error: "Password salah." }, 401);
  }
  const res = json({ ok: true });
  res.cookies.set(SESSION_COOKIE, sessionToken(), {
    httpOnly: true,
    sameSite: "lax",
    secure: process.env.NODE_ENV === "production",
    path: "/",
    maxAge: SESSION_MAX_AGE,
  });
  return res;
}
