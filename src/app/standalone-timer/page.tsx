import type { Metadata } from "next";
import StandaloneTimer from "@/components/stage/StandaloneTimer";

export const metadata: Metadata = {
  title: "Timer Mandiri: ITS TV 2027",
};

export default function StandaloneTimerPage() {
  return <StandaloneTimer />;
}