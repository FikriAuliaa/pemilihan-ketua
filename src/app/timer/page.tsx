import { connection } from "next/server";
import type { Metadata } from "next";
import { Suspense } from "react";
import { isPasswordConfigured, isStageAuthenticated } from "@/lib/auth";
import LoginForm from "@/components/admin/LoginForm";
import TimerController from "@/components/stage/TimerController";

export const metadata: Metadata = {
  title: "Controller Timer: ITS TV 2027",
};

async function TimerGate() {
  await connection();
  if (await isStageAuthenticated()) return <TimerController />;
  return <LoginForm scope="stage" configured={isPasswordConfigured()} />;
}

export default function TimerPage() {
  return (
    <Suspense
      fallback={
        <div className="brand-bg grid min-h-dvh place-items-center text-on-surface-variant">
          Memuat controller timer...
        </div>
      }
    >
      <TimerGate />
    </Suspense>
  );
}