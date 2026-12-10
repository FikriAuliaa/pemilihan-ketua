import { readDb } from "@/lib/db";
import { json, withAdmin } from "@/lib/api";

export async function GET() {
  return withAdmin(async () => json(await readDb()));
}
