import { NextResponse } from "next/server";
import { isOpenAIConfigError } from "@/lib/ai";
import { requireApiUserId } from "@/lib/api-auth";
import {
  getFileLifeBranch,
  listFileMemories,
  listFileProfileDocuments,
  readUserProfile,
  updateFileLifeBranch,
} from "@/lib/file-user-store";
import { calibrateBranchBasePersona } from "@/lib/life-branch";
import { recordUserEvent } from "@/lib/user-memory";

export const runtime = "nodejs";

export async function POST(request: Request) {
  try {
    const auth = await requireApiUserId(request);

    if ("response" in auth) {
      return auth.response;
    }

    const body = (await request.json()) as { branchId?: unknown };
    const branchId = typeof body.branchId === "string" ? body.branchId.trim() : "";
    const branch = branchId
      ? await getFileLifeBranch(auth.userId, branchId)
      : null;

    if (!branch) {
      return NextResponse.json({ error: "没有找到这条人生分叉。" }, { status: 404 });
    }

    if (!branch.pastPersona) {
      return NextResponse.json(
        { error: "请先完成过去人格蒸馏。" },
        { status: 409 },
      );
    }

    const [profile, profileDocuments, memories] = await Promise.all([
      readUserProfile(auth.userId),
      listFileProfileDocuments(auth.userId),
      listFileMemories(auth.userId, { sortByImportance: true, take: 60 }),
    ]);
    const branchBasePersona = await calibrateBranchBasePersona(branch, {
      personaExists: profileDocuments.length > 0 || memories.length > 0,
      registeredProfile: {
        birthDate: profile?.birthDate,
        gender: profile?.gender,
      },
      profileDocuments: profileDocuments.map((document) => ({
        section: document.section,
        title: document.title,
        content: document.content,
        updatedAt: document.updatedAt,
      })),
      memories: memories.map((memory) => ({
        type: memory.type,
        content: memory.content,
        importance: memory.importance,
        confidence: memory.confidence,
        createdAt: memory.createdAt,
      })),
    });

    if (!branchBasePersona) {
      return NextResponse.json(
        { error: "时间校验结果不完整，请稍后再试一次。" },
        { status: 502 },
      );
    }

    const saved = await updateFileLifeBranch(auth.userId, branch.id, {
      branchBasePersona,
      status: "past_persona_generated",
    });

    await recordUserEvent(
      {
        type: "life_branch.persona_calibrated",
        payload: {
          branchId: branch.id,
          stableTraitCount: branchBasePersona.stableTraits.length,
        },
      },
      auth.userId,
    );

    return NextResponse.json({ branch: saved, branchBasePersona });
  } catch (error) {
    console.error(error);

    return NextResponse.json(
      {
        error: isOpenAIConfigError(error)
          ? "还没有配置 AI，暂时无法完成时间校验。"
          : "时间校验暂时没有完成，请稍后再试一次。",
      },
      { status: 500 },
    );
  }
}

