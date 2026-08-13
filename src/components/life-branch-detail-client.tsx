"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import {
  ArrowLeft,
  BriefcaseBusiness,
  CircleDot,
  GitFork,
  Heart,
  Loader2,
  MapPin,
  Target,
  Users,
} from "lucide-react";
import { PageHeader } from "@/components/page-header";
import { Button } from "@/components/ui/button";
import { fetchWithLocalUser } from "@/lib/local-user-client";
import type { LifeBranch } from "@/lib/life-branch-types";

export function LifeBranchDetailClient({ branchId }: { branchId: string }) {
  const [branch, setBranch] = useState<LifeBranch | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");

  useEffect(() => {
    let active = true;

    async function loadBranch() {
      try {
        const response = await fetchWithLocalUser(
          `/api/life-branch?id=${encodeURIComponent(branchId)}`,
        );
        const data = (await response.json()) as { branch?: LifeBranch; error?: string };

        if (!response.ok || !data.branch) {
          throw new Error(data.error || "没有找到这条人生分叉。");
        }

        if (active) {
          setBranch(data.branch);
        }
      } catch (caught) {
        if (active) {
          setError(caught instanceof Error ? caught.message : "这条人生线暂时无法打开。");
        }
      } finally {
        if (active) {
          setLoading(false);
        }
      }
    }

    void loadBranch();

    return () => {
      active = false;
    };
  }, [branchId]);

  if (loading) {
    return (
      <div className="grid min-h-[60vh] place-items-center">
        <div className="text-center text-sm text-[#8993A4]">
          <Loader2 className="mx-auto mb-3 size-6 animate-spin text-[#D8B46A]" />
          正在打开这条人生线…
        </div>
      </div>
    );
  }

  if (!branch || error) {
    return (
      <div className="mx-auto max-w-2xl rounded-3xl border border-white/10 bg-white/[0.045] p-8 text-center">
        <p className="text-[#F3CED5]">{error || "没有找到这条人生分叉。"}</p>
        <Button asChild variant="glass" className="mt-5">
          <Link href="/life-branch">
            <ArrowLeft />
            返回人生分叉
          </Link>
        </Button>
      </div>
    );
  }

  const realChoice = branch.options.find((option) => option.id === branch.realChoiceId);
  const parallelChoice = branch.options.find(
    (option) => option.id === branch.parallelChoiceId,
  );
  const state = branch.initialWorldState;

  return (
    <div className="mx-auto w-full max-w-5xl">
      <PageHeader
        eyebrow="Parallel Life Timeline"
        title={`如果当时，我选择了${parallelChoice?.title ? `「${parallelChoice.title}」` : "另一条路"}`}
        description="从那个真实分叉点出发，这里只记录另一种可能怎样一步步发生。"
      >
        <Button asChild variant="glass">
          <Link href="/life-branch">
            <ArrowLeft />
            返回分叉系统
          </Link>
        </Button>
      </PageHeader>

      <section className="rounded-[2rem] border border-white/12 bg-[#080C18]/68 p-5 shadow-[0_28px_100px_rgba(0,0,0,0.32)] backdrop-blur-2xl sm:p-8">
        <div className="grid gap-4 sm:grid-cols-[1fr_auto_1fr] sm:items-center">
          <ChoiceCard label="现实中的你" title={realChoice?.title ?? "未知"} />
          <div className="mx-auto grid size-12 place-items-center rounded-full border border-[#D8B46A]/30 bg-[#D8B46A]/10">
            <GitFork className="size-5 text-[#D8B46A]" />
          </div>
          <ChoiceCard label="屏幕里的你" title={parallelChoice?.title ?? "未知"} highlight />
        </div>
        <p className="mt-5 text-center text-xs tracking-[0.18em] text-[#6F7787]">
          {formatBranchDate(branch.branchDate)} · {branch.ageAtBranch ?? "?"} 岁
        </p>
      </section>

      <div className="relative mt-8 pl-8 sm:pl-12">
        <div className="absolute bottom-0 left-[11px] top-1 w-px bg-[linear-gradient(to_bottom,rgba(216,180,106,0.65),rgba(139,124,246,0.26),rgba(255,255,255,0.05))] sm:left-[19px]" />

        <TimelineNode icon={<GitFork className="size-4" />}>
          <p className="text-xs uppercase tracking-[0.22em] text-[#D8B46A]">
            {formatBranchDate(branch.branchDate)}
          </p>
          <h2 className="mt-2 text-xl font-semibold text-[#F4EFE7]">你走向了另一条人生</h2>
          <p className="mt-3 text-sm leading-7 text-[#8993A4]">
            {branch.decision.context}
          </p>
        </TimelineNode>

        <TimelineNode icon={<CircleDot className="size-4" />}>
          <p className="text-xs uppercase tracking-[0.22em] text-[#8B7CF6]">第一幕</p>
          <h2 className="mt-2 text-xl font-semibold text-[#F4EFE7]">
            {state?.location || "新选择发生之后"}
          </h2>
          <div className="mt-4 whitespace-pre-wrap text-sm leading-8 text-[#B2BBC8]">
            {branch.openingNarrative || "第一幕还没有生成。"}
          </div>

          {state ? (
            <details className="mt-6 rounded-2xl border border-white/10 bg-white/[0.035] p-4 open:bg-white/[0.05]">
              <summary className="cursor-pointer text-sm font-medium text-[#E4DDD2]">
                查看这一刻的状态
              </summary>
              <div className="mt-4 grid gap-3 sm:grid-cols-2">
                <StateItem icon={<MapPin />} label="地点" value={state.location} />
                <StateItem
                  icon={<BriefcaseBusiness />}
                  label="学业 / 职业"
                  value={state.educationOrCareer}
                />
                <StateItem icon={<Users />} label="关系" value={state.relationshipState} />
                <StateItem icon={<Heart />} label="情绪" value={state.emotionalState} />
                <StateItem icon={<Target />} label="当前目标" value={state.primaryGoal} />
                <StateItem icon={<CircleDot />} label="核心冲突" value={state.primaryConflict} />
              </div>
            </details>
          ) : null}
        </TimelineNode>

        {(branch.events ?? []).map((event) => (
          <TimelineNode key={event.id} icon={<CircleDot className="size-4" />}>
            <p className="text-xs uppercase tracking-[0.22em] text-[#D8B46A]">{event.date}</p>
            <h2 className="mt-2 text-xl font-semibold text-[#F4EFE7]">{event.title}</h2>
            <p className="mt-3 text-sm leading-7 text-[#9AA4B4]">{event.description}</p>
            {event.dimensions.length ? (
              <div className="mt-4 flex flex-wrap gap-2">
                {event.dimensions.map((dimension) => (
                  <span
                    key={dimension}
                    className="rounded-full border border-white/10 bg-white/[0.045] px-3 py-1 text-xs text-[#7F899B]"
                  >
                    {dimension}
                  </span>
                ))}
              </div>
            ) : null}
          </TimelineNode>
        ))}
      </div>

      <p className="pb-8 pt-4 text-center text-xs leading-6 text-[#687284]">
        这不是对未来的预测，而是一种基于你的经历、人格与选择生成的可能人生。
      </p>
    </div>
  );
}

function ChoiceCard({
  label,
  title,
  highlight = false,
}: {
  label: string;
  title: string;
  highlight?: boolean;
}) {
  return (
    <div
      className={
        highlight
          ? "rounded-3xl border border-[#8B7CF6]/30 bg-[#8B7CF6]/[0.08] p-5"
          : "rounded-3xl border border-white/10 bg-white/[0.035] p-5"
      }
    >
      <p className="text-xs text-[#6F7787]">{label}</p>
      <p className="mt-2 font-medium text-[#F4EFE7]">{title}</p>
    </div>
  );
}

function TimelineNode({
  icon,
  children,
}: {
  icon: React.ReactNode;
  children: React.ReactNode;
}) {
  return (
    <article className="relative mb-6 rounded-[1.75rem] border border-white/10 bg-[#080C18]/62 p-5 backdrop-blur-xl sm:p-7">
      <span className="absolute -left-[2.05rem] top-6 grid size-7 place-items-center rounded-full border border-[#D8B46A]/35 bg-[#111422] text-[#D8B46A] sm:-left-[3.08rem] sm:size-9">
        {icon}
      </span>
      {children}
    </article>
  );
}

function StateItem({
  icon,
  label,
  value,
}: {
  icon: React.ReactNode;
  label: string;
  value: string;
}) {
  return (
    <div className="flex gap-3 rounded-xl border border-white/[0.07] bg-[#070A14]/50 p-3">
      <span className="mt-0.5 text-[#D8B46A] [&_svg]:size-4">{icon}</span>
      <span>
        <span className="block text-[11px] text-[#657083]">{label}</span>
        <span className="mt-1 block text-xs leading-5 text-[#C6CDD7]">{value}</span>
      </span>
    </div>
  );
}

function formatBranchDate(value: string) {
  const [year, month] = value.split("-");

  return year && month ? `${year}.${month}` : value;
}

