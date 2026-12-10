import { drawQuestion } from "@/lib/db";
import { handleError, json, readBody } from "@/lib/api";

export async function POST(req: Request) {
  try {
    const body = await readBody(req);
    const categoryId = typeof body.categoryId === "string" ? body.categoryId : null;
    const question = await drawQuestion(categoryId);
    if (!question) {
      return json({ error: "Semua pertanyaan di pilihan ini sudah ditanyakan." }, 409);
    }
    return json({ question });
  } catch (err) {
    return handleError(err);
  }
}
