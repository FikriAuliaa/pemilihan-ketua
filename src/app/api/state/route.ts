import { connection } from "next/server";
import { getPublicState } from "@/lib/db";
import { handleError, json } from "@/lib/api";

export async function GET() {
  await connection();
  try {
    return json(await getPublicState());
  } catch (err) {
    return handleError(err);
  }
}
