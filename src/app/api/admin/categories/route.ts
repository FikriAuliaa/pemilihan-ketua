import { createCategory } from "@/lib/db";
import { json, readBody, withAdmin } from "@/lib/api";

export async function POST(req: Request) {
  return withAdmin(async () => json(await createCategory(await readBody(req)), 201));
}
