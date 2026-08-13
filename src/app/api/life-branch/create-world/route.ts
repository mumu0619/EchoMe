import { NextResponse } from "next/server";
import { isOpenAIConfigError } from "@/lib/ai";
import { requireApiUserId } from "@/lib/api-auth";
import {
  getFileLifeBranch,
  updateFileLifeBranch,
} from "@/lib/file-user-store";
import { generateInitialLifeBranchWorld } from "@/lib/life-branch";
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

    if (!branch.branchBasePersona || !branch.userValidatedPastPersona) {
      return NextResponse.json(
        { error: "请先确认那时的自己，再开始另一条人生。" },
        { status: 409 },
      );
    }

    const generated = await generateInitialLifeBranchWorld(branch);

    if (!generated) {
      return NextResponse.json(
        { error: "另一条人生的第一幕生成不完整，请稍后再试一次。" },
        { status: 502 },
      );
    }

    const saved = await updateFileLifeBranch(auth.userId, branch.id, {
      ...generated,
      status: "world_created",
    });

    await recordUserEvent(
      {
        type: "life_branch.world_created",
        payload: {
          branchId: branch.id,
          eventCount: generated.events.length,
          parallelChoiceId: branch.parallelChoiceId,
        },
      },
      auth.userId,
    );

    return NextResponse.json({ branch: saved });
  } catch (error) {
    console.error(error);

    return NextResponse.json(
      {
        error: isOpenAIConfigError(error)
          ? "还没有配置 AI，暂时无法开始另一条人生。"
          : "另一条人生暂时没有生成，请稍后再试一次。",
      },
      { status: 500 },
    );
  }
}

