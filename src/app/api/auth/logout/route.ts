import { SESSION_COOKIES } from "@/lib/auth";
import { json, readBody } from "@/lib/api";

/** Keluar dari CMS saja; sesi panggung di perangkat yang sama tetap aktif. */
export async function POST(req: Request) {
  const { scope } = await readBody(req);
  const res = json({ ok: true });
  res.cookies.delete(SESSION_COOKIES[scope === "stage" ? "stage" : "admin"]);
  return res;
}
