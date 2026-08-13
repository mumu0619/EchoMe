import type { Metadata } from "next";
import { ProfileClient } from "@/components/profile-client";

export const metadata: Metadata = {
  title: "回声档案",
  description: "查看和导出 EchoMe 对你的记忆、人格、价值观与表达方式的理解。",
};

export default function ProfilePage() {
  return <ProfileClient />;
}
