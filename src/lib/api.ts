import { NextResponse } from "next/server";
import { DbError } from "./db";
import { isAuthenticated, isStageAuthenticated } from "./auth";

export function json(data: unknown, status = 200) {
  return NextResponse.json(data, {
    status,
    headers: { "Cache-Control": "no-store" },
  });
}

export function handleError(err: unknown) {
  if (err instanceof DbError) return json({ error: err.message }, err.status);
  console.error(err);
  return json({ error: "Terjadi kesalahan pada server." }, 500);
}

export async function readBody(req: Request): Promise<Record<string, unknown>> {
  try {
    const body = await req.json();
    return body && typeof body === "object" ? (body as Record<string, unknown>) : {};
  } catch {
    return {};
  }
}

/** Jalankan handler hanya jika layar panggung (atau admin) sudah login. */
export async function withStage(handler: () => Promise<Response>) {
  if (!(await isStageAuthenticated())) {
    return json({ error: "Sesi panggung berakhir. Silakan login kembali." }, 401);
  }
  try {
    return await handler();
  } catch (err) {
    return handleError(err);
  }
}

/** Jalankan handler hanya jika admin sudah login. */
export async function withAdmin(handler: () => Promise<Response>) {
  if (!(await isAuthenticated())) {
    return json({ error: "Sesi admin berakhir. Silakan login kembali." }, 401);
  }
  try {
    return await handler();
  } catch (err) {
    return handleError(err);
  }
}
