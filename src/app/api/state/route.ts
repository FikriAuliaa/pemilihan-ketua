import { connection } from "next/server";
import { getPublicState } from "@/lib/db";
import { json, withStage } from "@/lib/api";

export async function GET() {
  await connection();
  return withStage(async () => json(await getPublicState()));
}
