import type { Metadata, Viewport } from "next";
import "@fontsource-variable/red-hat-display";
import "@fontsource-variable/commissioner";
import "@fontsource-variable/source-code-pro";
import "./globals.css";

export const metadata: Metadata = {
  title: "Pengacak Pertanyaan Debat: ITS TV 2027",
  description: "Pengacak pertanyaan debat dan CMS bank soal pemilihan Ketua ITS TV.",
};

export const viewport: Viewport = {
  themeColor: "#dcffff",
};

export default function RootLayout({ children }: LayoutProps<"/">) {
  return (
    <html lang="id" className="h-full antialiased">
      <body className="min-h-full flex flex-col">{children}</body>
    </html>
  );
}
