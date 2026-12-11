import { connection } from "next/server";
import { Suspense } from "react";
import { isPasswordConfigured, isStageAuthenticated } from "@/lib/auth";
import LoginForm from "@/components/admin/LoginForm";
import Stage from "@/components/stage/Stage";

async function StageGate() {
  // Wajib per permintaan: password hanya ada saat runtime, bukan saat build.
  await connection();
  if (await isStageAuthenticated()) return <Stage />;
  return <LoginForm scope="stage" configured={isPasswordConfigured()} />;
}

export default function Home() {
  return (
    <Suspense
      fallback={
        <div className="brand-bg grid min-h-dvh place-items-center text-on-surface-variant">
          Memuat layar panggung...
        </div>
      }
    >
      <StageGate />
    </Suspense>
  );
}
