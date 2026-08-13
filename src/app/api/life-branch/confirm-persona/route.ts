import { NextResponse } from "next/server";
import { requireApiUserId } from "@/lib/api-auth";
import {
  getFileLifeBranch,
  updateFileLifeBranch,
} from "@/lib/file-user-store";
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
      summary?: unknown;
      coreStates?: unknown;
      unknownAreas?: unknown;
    };
    const branchId = typeof body.branchId === "string" ? body.branchId.trim() : "";
    const branch = branchId
      ? await getFileLifeBranch(auth.userId, branchId)
      : null;

    if (!branch) {
      return NextResponse.json({ error: "没有找到这条人生分叉。" }, { status: 404 });
    }

    if (!branch.pastPersona || !branch.branchBasePersona) {
      return NextResponse.json(
        { error: "过去人格还没有完成时间校验。" },
        { status: 409 },
      );
    }

    const summary = typeof body.summary === "string" ? body.summary.trim() : "";
    const coreStates = toStringArray(body.coreStates, 8);
    const unknownAreas = toStringArray(body.unknownAreas, 8);

    if (!summary || coreStates.length < 3) {
      return NextResponse.json(
        { error: "请确认总结，并保留至少 3 条那时的核心状态。" },
        { status: 400 },
      );
    }

    const userValidatedPastPersona = {
      summary,
      coreStates,
      unknownAreas,
      validatedAt: new Date().toISOString(),
    };
    const saved = await updateFileLifeBranch(auth.userId, branch.id, {
      userValidatedPastPersona,
      status: "persona_confirmed",
    });

    await recordUserEvent(
      {
        type: "life_branch.persona_confirmed",
        payload: { branchId: branch.id, coreStateCount: coreStates.length },
      },
      auth.userId,
    );

    return NextResponse.json({ branch: saved, userValidatedPastPersona });
  } catch (error) {
    console.error(error);

    return NextResponse.json(
      { error: "过去人格暂时没有保存，请稍后再试一次。" },
      { status: 500 },
    );
  }
}

function toStringArray(value: unknown, maxLength: number) {
  if (!Array.isArray(value)) {
    return [];
  }

  return value
    .filter((item): item is string => typeof item === "string")
    .map((item) => item.trim())
    .filter(Boolean)
    .slice(0, maxLength);
}

