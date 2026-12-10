import {
  checkPassword,
  isPasswordConfigured,
  type Scope,
  SESSION_COOKIES,
  SESSION_MAX_AGE,
  sessionToken,
} from "@/lib/auth";
import { json, readBody } from "@/lib/api";

export async function POST(req: Request) {
  if (!isPasswordConfigured()) {
    return json({ error: "ADMIN_PASSWORD belum diatur di file .env." }, 500);
  }
  const { password, scope: rawScope } = await readBody(req);
  const scope: Scope = rawScope === "stage" ? "stage" : "admin";
  if (!checkPassword(password, scope)) {
    return json({ error: "Password salah." }, 401);
  }
  const res = json({ ok: true });
  res.cookies.set(SESSION_COOKIES[scope], sessionToken(scope), {
    httpOnly: true,
    sameSite: "lax",
    secure: process.env.NODE_ENV === "production",
    path: "/",
    maxAge: SESSION_MAX_AGE,
  });
  return res;
}
