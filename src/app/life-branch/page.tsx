import type { Metadata } from "next";
import { LifeBranchClient } from "@/components/life-branch-client";

export const metadata: Metadata = {
  title: "人生分叉",
  description: "回到一个你曾经认真犹豫过的瞬间，让另一个你走向没有被选择的路。",
};

export default function LifeBranchPage() {
  return <LifeBranchClient />;
}
