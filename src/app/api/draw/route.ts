import { drawQuestion } from "@/lib/db";
import { json, readBody, withStage } from "@/lib/api";

export async function POST(req: Request) {
  return withStage(async () => {
    const body = await readBody(req);
    const categoryId = typeof body.categoryId === "string" ? body.categoryId : null;
    const result = await drawQuestion(categoryId);
    if (!result) {
      return json({ error: "Semua pertanyaan di pilihan ini sudah ditanyakan." }, 409);
    }
    return json(result);
  });
}
