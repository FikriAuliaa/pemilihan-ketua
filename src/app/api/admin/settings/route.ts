import { updateSettings } from "@/lib/db";
import { json, readBody, withAdmin } from "@/lib/api";

export async function PATCH(req: Request) {
  return withAdmin(async () => json(await updateSettings(await readBody(req))));
}
