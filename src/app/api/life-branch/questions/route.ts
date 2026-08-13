import { NextResponse } from "next/server";
import { isOpenAIConfigError } from "@/lib/ai";
import { requireApiUserId } from "@/lib/api-auth";
import {
  getFileLifeBranch,
  listFileProfileDocuments,
  readUserProfile,
  updateFileLifeBranch,
} from "@/lib/file-user-store";
import { generateLifeBranchQuestions } from "@/lib/life-branch";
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
      regenerate?: unknown;
    };
    const branchId = typeof body.branchId === "string" ? body.branchId.trim() : "";
    const branch = branchId
      ? await getFileLifeBranch(auth.userId, branchId)
      : null;

    if (!branch) {
      return NextResponse.json({ error: "没有找到这条人生分叉。" }, { status: 404 });
    }

    if (branch.questions.length >= 6 && body.regenerate !== true) {
      return NextResponse.json({ branch, questions: branch.questions, existing: true });
    }

    const [profile, profileDocuments] = await Promise.all([
      readUserProfile(auth.userId),
      listFileProfileDocuments(auth.userId),
    ]);
    const questions = await generateLifeBranchQuestions(branch, {
      personaExists: profileDocuments.length > 0,
      registeredProfile: {
        birthDate: profile?.birthDate,
        gender: profile?.gender,
      },
    });

    if (!questions) {
      return NextResponse.json(
        { error: "寻找过去的提问生成不完整，请稍后再试一次。" },
        { status: 502 },
      );
    }

    const saved = await updateFileLifeBranch(auth.userId, branch.id, {
      questions,
      pastPersona: undefined,
      branchBasePersona: undefined,
      userValidatedPastPersona: undefined,
      initialWorldState: undefined,
      openingNarrative: undefined,
      events: undefined,
      status: "questions_generated",
    });

    await recordUserEvent(
      {
        type: "life_branch.questions_generated",
        payload: { branchId: branch.id, questionCount: questions.length },
      },
      auth.userId,
    );

    return NextResponse.json({ branch: saved, questions, existing: false });
  } catch (error) {
    console.error(error);

    return NextResponse.json(
      {
        error: isOpenAIConfigError(error)
          ? "还没有配置 AI，暂时无法寻找那时的你。"
          : "寻找过去的提问暂时没有生成，请稍后再试一次。",
      },
      { status: 500 },
    );
  }
}

