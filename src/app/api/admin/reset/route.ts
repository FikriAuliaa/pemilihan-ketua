import { resetQuestions } from "@/lib/db";
import { json, readBody, withAdmin } from "@/lib/api";

export async function POST(req: Request) {
  return withAdmin(async () => {
    const { categoryId } = await readBody(req);
    return json(await resetQuestions(typeof categoryId === "string" ? categoryId : null));
  });
}
