import { importQuestions } from "@/lib/db";
import { json, readBody, withAdmin } from "@/lib/api";

export async function POST(req: Request) {
  return withAdmin(async () => {
    const body = await readBody(req);
    return json(await importQuestions(body.items, body.defaultCategoryId));
  });
}
