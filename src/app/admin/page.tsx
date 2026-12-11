import { connection } from "next/server";
import type { Metadata } from "next";
import { Suspense } from "react";
import { isAuthenticated, isPasswordConfigured } from "@/lib/auth";
import AdminApp from "@/components/admin/AdminApp";
import LoginForm from "@/components/admin/LoginForm";

export const metadata: Metadata = {
  title: "CMS Bank Pertanyaan: ITS TV 2027",
};

async function AdminGate() {
  // Wajib per permintaan: password hanya ada saat runtime, bukan saat build.
  await connection();
  if (await isAuthenticated()) return <AdminApp />;
  return <LoginForm scope="admin" configured={isPasswordConfigured()} />;
}

export default function AdminPage() {
  return (
    <Suspense
      fallback={
        <div className="brand-bg grid min-h-dvh place-items-center text-on-surface-variant">
          Memuat CMS...
        </div>
      }
    >
      <AdminGate />
    </Suspense>
  );
}
