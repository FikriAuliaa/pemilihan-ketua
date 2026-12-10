import { deleteQuestion, updateQuestion } from "@/lib/db";
import { json, readBody, withAdmin } from "@/lib/api";

type Ctx = { params: Promise<{ id: string }> };

export async function PATCH(req: Request, { params }: Ctx) {
  return withAdmin(async () => {
    const { id } = await params;
    return json(await updateQuestion(id, await readBody(req)));
  });
}

export async function DELETE(_req: Request, { params }: Ctx) {
  return withAdmin(async () => {
    const { id } = await params;
    return json(await deleteQuestion(id));
  });
}
