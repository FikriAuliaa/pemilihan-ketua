import { controlTimer } from "@/lib/db";
import { json, readBody, withStage } from "@/lib/api";

/** Mulai, jeda, atau reset timer bicara untuk semua layar panggung. */
export async function POST(req: Request) {
  return withStage(async () => {
    const { action, seconds } = await readBody(req);
    return json(await controlTimer(action, seconds));
  });
}
