import type { Metadata } from "next";
import { LifeBranchDetailClient } from "@/components/life-branch-detail-client";

export const metadata: Metadata = {
  title: "人生分叉",
  description: "查看另一个你从真实分叉点开始展开的可能人生。",
};

export default async function LifeBranchDetailPage({
  params,
}: {
  params: Promise<{ id: string }>;
}) {
  const { id } = await params;

  return <LifeBranchDetailClient branchId={id} />;
}
