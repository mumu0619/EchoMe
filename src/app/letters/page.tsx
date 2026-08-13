import type { Metadata } from "next";
import { LettersClient } from "@/components/letters-client";

export const metadata: Metadata = {
  title: "人生回信",
  description: "把此刻的困惑写下来，让逐渐成形的另一个你回应你。",
};

export default function LettersPage() {
  return <LettersClient />;
}
