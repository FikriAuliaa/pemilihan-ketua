import { connection } from "next/server";
import { getLive } from "@/lib/db";
import { json, withStage } from "@/lib/api";

/** Ringan, dipanggil tiap detik oleh layar panggung untuk sinkron soal yang tampil. */
export async function GET() {
  await connection();
  return withStage(async () => json(await getLive()));
}
