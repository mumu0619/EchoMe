import { NextResponse } from "next/server";
import { requireApiUserId } from "@/lib/api-auth";
import {
  createFileLifeBranch,
  getFileLifeBranch,
  listFileLifeBranches,
  readUserProfile,
} from "@/lib/file-user-store";
import {
  validateLifeBranchCreation,
  type LifeBranchCreationInput,
} from "@/lib/life-branch";
import { recordUserEvent } from "@/lib/user-memory";

export const runtime = "nodejs";

export async function GET(request: Request) {
  const auth = await requireApiUserId(request);

  if ("response" in auth) {
    return auth.response;
  }

  const id = new URL(request.url).searchParams.get("id")?.trim();

  if (id) {
    const branch = await getFileLifeBranch(auth.userId, id);

    return branch
      ? NextResponse.json({ branch })
      : NextResponse.json({ error: "没有找到这条人生分叉。" }, { status: 404 });
  }

  return NextResponse.json({ branches: await listFileLifeBranches(auth.userId) });
}

export async function POST(request: Request) {
  try {
    const auth = await requireApiUserId(request);

    if ("response" in auth) {
      return auth.response;
    }

    const body = (await request.json()) as LifeBranchCreationInput;
    const profile = await readUserProfile(auth.userId);
    const parsed = validateLifeBranchCreation(body, profile?.birthDate);

    if ("error" in parsed) {
      return NextResponse.json({ error: parsed.error }, { status: 400 });
    }

    const branch = await createFileLifeBranch(auth.userId, parsed.value);

    if (!branch) {
      return NextResponse.json(
        { error: "人生分叉暂时无法保存，请稍后再试。" },
        { status: 500 },
      );
    }

    await recordUserEvent(
      {
        type: "life_branch.created",
        payload: {
          branchId: branch.id,
          branchDate: branch.branchDate,
          ageAtBranch: branch.ageAtBranch,
        },
      },
      auth.userId,
    );

    return NextResponse.json({ branch }, { status: 201 });
  } catch (error) {
    console.error(error);

    return NextResponse.json(
      { error: "人生分叉暂时没有保存下来，请稍后再试。" },
      { status: 500 },
    );
  }
}

