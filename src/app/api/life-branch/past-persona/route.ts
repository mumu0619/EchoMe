import { NextResponse } from "next/server";
import { isOpenAIConfigError } from "@/lib/ai";
import { requireApiUserId } from "@/lib/api-auth";
import {
  getFileLifeBranch,
  updateFileLifeBranch,
} from "@/lib/file-user-store";
import { distillPastPersona } from "@/lib/life-branch";
import { recordUserEvent } from "@/lib/user-memory";

export const runtime = "nodejs";

export async function POST(request: Request) {
  try {
    const auth = await requireApiUserId(request);

    if ("response" in auth) {
      return auth.response;
    }

    const body = (await request.json()) as {
      branchId?: unknown;
      answers?: unknown;
    };
    const branchId = typeof body.branchId === "string" ? body.branchId.trim() : "";
    const branch = branchId
      ? await getFileLifeBranch(auth.userId, branchId)
      : null;

    if (!branch) {
      return NextResponse.json({ error: "没有找到这条人生分叉。" }, { status: 404 });
    }

    const answerMap = new Map<string, string>();

    if (Array.isArray(body.answers)) {
      for (const item of body.answers) {
        if (typeof item !== "object" || item === null) {
          continue;
        }

        const candidate = item as Record<string, unknown>;
        const id = typeof candidate.id === "string" ? candidate.id : "";
        const answer = typeof candidate.answer === "string" ? candidate.answer.trim() : "";

        if (id && answer) {
          answerMap.set(id, answer);
        }
      }
    }

    const questions = branch.questions.map((question) => ({
      ...question,
      answer: answerMap.get(question.id) || question.answer || "",
    }));
    const answeredCount = questions.filter((question) => question.answer?.trim()).length;

    if (questions.length < 6 || answeredCount < 6) {
      return NextResponse.json(
        { error: "请至少完成 6 个问题，才能还原那时的你。" },
        { status: 400 },
      );
    }

    const pastPersona = await distillPastPersona({ ...branch, questions });

    if (!pastPersona) {
      return NextResponse.json(
        { error: "过去人格蒸馏结果不完整，请补充回答后再试。" },
        { status: 502 },
      );
    }

    const saved = await updateFileLifeBranch(auth.userId, branch.id, {
      questions,
      pastPersona,
      status: "past_persona_generated",
    });

    await recordUserEvent(
      {
        type: "life_branch.past_persona_generated",
        payload: { branchId: branch.id, answeredCount },
      },
      auth.userId,
    );

    return NextResponse.json({ branch: saved, pastPersona });
  } catch (error) {
    console.error(error);

    return NextResponse.json(
      {
        error: isOpenAIConfigError(error)
          ? "还没有配置 AI，暂时无法还原那时的你。"
          : "过去人格暂时没有生成，请稍后再试一次。",
      },
      { status: 500 },
    );
  }
}

