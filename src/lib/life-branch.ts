import { randomUUID } from "node:crypto";
import { createJsonCompletion, loadPrompt } from "@/lib/ai";
import type {
  BranchBasePersona,
  InitialWorldState,
  LifeBranch,
  LifeBranchEvent,
  LifeBranchOption,
  LifeBranchQuestion,
  PastPersona,
  PastPersonaTrait,
  StableBranchTrait,
} from "@/lib/life-branch-types";

export type LifeBranchCreationInput = {
  branchDate?: unknown;
  ageAtBranch?: unknown;
  decisionTitle?: unknown;
  decisionContext?: unknown;
  decisionImportance?: unknown;
  options?: unknown;
  realChoiceId?: unknown;
  parallelChoiceId?: unknown;
};

export type CurrentPersonaCalibrationContext = {
  personaExists: boolean;
  registeredProfile: {
    birthDate?: string;
    gender?: string;
  };
  profileDocuments: Array<{
    section: string;
    title: string;
    content: string;
    updatedAt: string;
  }>;
  memories: Array<{
    type: string;
    content: string;
    importance?: number | null;
    confidence?: number | null;
    createdAt: string;
  }>;
};

type QuestionsResponse = { questions?: unknown };
type PastPersonaResponse = { pastPersona?: unknown };
type CalibrationResponse = { branchBasePersona?: unknown };
type InitialWorldResponse = {
  initialWorldState?: unknown;
  openingNarrative?: unknown;
  events?: unknown;
};

export function validateLifeBranchCreation(
  input: LifeBranchCreationInput,
  birthDate?: string,
) {
  const branchDate = normalizeBranchDate(input.branchDate);
  const decisionTitle = cleanText(input.decisionTitle);
  const decisionContext = cleanText(input.decisionContext);
  const decisionImportance = cleanText(input.decisionImportance);
  const options = normalizeOptions(input.options);
  const realChoiceId = cleanText(input.realChoiceId);
  const parallelChoiceId = cleanText(input.parallelChoiceId);
  const calculatedAge = calculateAgeAtBranch(birthDate, branchDate);
  const suppliedAge = normalizeAge(input.ageAtBranch);
  const ageAtBranch = calculatedAge ?? suppliedAge;

  if (!branchDate) {
    return { error: "请选择人生分叉发生的年月。" } as const;
  }

  if (!decisionTitle || !decisionContext) {
    return { error: "请填写重大选择和当时发生的事情。" } as const;
  }

  if (options.length < 2 || options.length > 5) {
    return { error: "人生分支需要包含 2～5 个有效选项。" } as const;
  }

  if (new Set(options.map((option) => option.id)).size !== options.length) {
    return { error: "人生分支选项标识重复，请重新添加选项。" } as const;
  }

  if (!options.some((option) => option.id === realChoiceId)) {
    return { error: "请选择现实中的你最终走过的选项。" } as const;
  }

  if (!options.some((option) => option.id === parallelChoiceId)) {
    return { error: "请选择希望屏幕里的你重新走的选项。" } as const;
  }

  if (realChoiceId === parallelChoiceId) {
    return { error: "现实选择和平行选择不能相同。" } as const;
  }

  if (typeof ageAtBranch !== "number") {
    return { error: "没有出生日期时，请填写分叉发生时的年龄。" } as const;
  }

  return {
    value: {
      branchDate,
      ageAtBranch,
      decision: {
        title: decisionTitle,
        context: decisionContext,
        ...(decisionImportance ? { importance: decisionImportance } : {}),
      },
      options,
      realChoiceId,
      parallelChoiceId,
    },
  } as const;
}

export function calculateAgeAtBranch(
  birthDate: string | undefined,
  branchDate: string | undefined,
) {
  if (!birthDate || !branchDate) {
    return undefined;
  }

  const birthMatch = birthDate.match(/^(\d{4})-(\d{2})-(\d{2})$/);
  const branchMatch = branchDate.match(/^(\d{4})-(\d{2})(?:-(\d{2}))?$/);

  if (!birthMatch || !branchMatch) {
    return undefined;
  }

  const [, birthYearRaw, birthMonthRaw, birthDayRaw] = birthMatch;
  const [, branchYearRaw, branchMonthRaw, branchDayRaw] = branchMatch;
  const birthYear = Number(birthYearRaw);
  const birthMonth = Number(birthMonthRaw);
  const birthDay = Number(birthDayRaw);
  const branchYear = Number(branchYearRaw);
  const branchMonth = Number(branchMonthRaw);
  const branchDay = Number(branchDayRaw ?? "1");
  let age = branchYear - birthYear;

  if (
    branchMonth < birthMonth ||
    (branchMonth === birthMonth && branchDay < birthDay)
  ) {
    age -= 1;
  }

  return age >= 0 && age <= 120 ? age : undefined;
}

export function getBranchChoice(branch: LifeBranch, choiceId: string) {
  return branch.options.find((option) => option.id === choiceId) ?? null;
}

export async function generateLifeBranchQuestions(
  branch: LifeBranch,
  context: {
    personaExists: boolean;
    registeredProfile: { birthDate?: string; gender?: string };
  },
) {
  const prompt = await loadPrompt("life-branch-question-generator.md");
  const result = await createJsonCompletion<QuestionsResponse>({
    system: prompt,
    user: JSON.stringify(
      {
        branch: toBranchPromptInput(branch),
        basic_user_context: {
          age_at_branch: branch.ageAtBranch ?? null,
          registered_birth_date: context.registeredProfile.birthDate ?? null,
          registered_gender: context.registeredProfile.gender ?? null,
          current_persona_exists: context.personaExists,
        },
        requested_question_count: 8,
      },
      null,
      2,
    ),
    temperature: 0.48,
    timeoutMs: 65_000,
    maxRetries: 0,
  });
  const questions = normalizeQuestions(result.questions);

  return questions.length >= 6 && questions.length <= 10 ? questions : null;
}

export async function distillPastPersona(branch: LifeBranch) {
  const prompt = await loadPrompt("past-persona-distillation.md");
  const input = JSON.stringify(
    {
      branch: toBranchPromptInput(branch),
      answers: branch.questions.map((question) => ({
        question: question.question,
        reason: question.reason,
        answer: cleanText(question.answer) || "unknown",
      })),
    },
    null,
    2,
  );

  for (let attempt = 0; attempt < 2; attempt += 1) {
    const result = await createJsonCompletion<PastPersonaResponse>({
      system: prompt,
      user: withStructureRetryInstruction(input, attempt),
      temperature: attempt === 0 ? 0.32 : 0.18,
      timeoutMs: 75_000,
      maxRetries: 0,
    });
    const normalized = normalizePastPersona(result.pastPersona);

    if (normalized) {
      return normalized;
    }
  }

  return null;
}

export async function calibrateBranchBasePersona(
  branch: LifeBranch,
  currentPersona: CurrentPersonaCalibrationContext,
) {
  const prompt = await loadPrompt("branch-persona-calibration.md");
  const input = JSON.stringify(
    {
      temporal_rule: "事实隔离，特征继承。当前人格只用于校验长期稳定特征。",
      branch: toBranchPromptInput(branch),
      past_persona: branch.pastPersona,
      current_persona_evidence: {
        persona_exists: currentPersona.personaExists,
        registered_profile: currentPersona.registeredProfile,
        profile_documents: currentPersona.profileDocuments.map((document) => ({
          ...document,
          content: truncateText(document.content, 1400),
        })),
        memories: currentPersona.memories.map((memory) => ({
          ...memory,
          content: truncateText(memory.content, 420),
        })),
      },
    },
    null,
    2,
  );

  for (let attempt = 0; attempt < 2; attempt += 1) {
    const result = await createJsonCompletion<CalibrationResponse>({
      system: prompt,
      user: withStructureRetryInstruction(input, attempt),
      temperature: attempt === 0 ? 0.24 : 0.14,
      timeoutMs: 85_000,
      maxRetries: 0,
    });
    const normalized = normalizeBranchBasePersona(
      result.branchBasePersona,
      branch,
    );

    if (normalized) {
      return normalized;
    }
  }

  return null;
}

export async function generateInitialLifeBranchWorld(branch: LifeBranch) {
  const prompt = await loadPrompt("life-branch-initial-world.md");
  const input = JSON.stringify(
    {
      temporal_rule: "事实隔离，特征继承。不得继承 futureInformationBlacklist 中的现实事实。",
      branch: toBranchPromptInput(branch),
      branch_base_persona: branch.branchBasePersona,
      user_validated_past_persona: branch.userValidatedPastPersona,
    },
    null,
    2,
  );

  for (let attempt = 0; attempt < 2; attempt += 1) {
    const result = await createJsonCompletion<InitialWorldResponse>({
      system: prompt,
      user: withStructureRetryInstruction(input, attempt),
      temperature: attempt === 0 ? 0.64 : 0.38,
      timeoutMs: 90_000,
      maxRetries: 0,
    });
    const normalized = normalizeInitialWorld(result);

    if (normalized) {
      return normalized;
    }
  }

  return null;
}

function withStructureRetryInstruction(input: string, attempt: number) {
  return attempt === 0
    ? input
    : `${input}\n\n上一次返回未通过结构完整性校验。请严格逐项满足系统消息中的 JSON 字段、数量与长度约束，只返回完整 JSON object。`;
}

function toBranchPromptInput(branch: LifeBranch) {
  const realChoice = getBranchChoice(branch, branch.realChoiceId);
  const parallelChoice = getBranchChoice(branch, branch.parallelChoiceId);

  return {
    branch_date: branch.branchDate,
    age_at_branch: branch.ageAtBranch ?? null,
    decision: branch.decision,
    options: branch.options,
    real_choice: realChoice,
    parallel_choice: parallelChoice,
  };
}

function normalizeBranchDate(value: unknown) {
  const text = cleanText(value);

  if (!/^\d{4}-(0[1-9]|1[0-2])(?:-(0[1-9]|[12]\d|3[01]))?$/.test(text)) {
    return "";
  }

  const date = new Date(`${text.length === 7 ? `${text}-01` : text}T00:00:00Z`);

  return Number.isNaN(date.getTime()) ? "" : text;
}

function normalizeAge(value: unknown) {
  const age = Number(value);

  return Number.isInteger(age) && age >= 0 && age <= 120 ? age : undefined;
}

function normalizeOptions(value: unknown): LifeBranchOption[] {
  if (!Array.isArray(value)) {
    return [];
  }

  return value
    .slice(0, 5)
    .map((item, index) => {
      const candidate = asRecord(item);
      const title = cleanText(candidate?.title);
      const description = cleanText(candidate?.description);
      const id = cleanText(candidate?.id) || `option_${index + 1}`;

      return title
        ? { id: id.slice(0, 64), title, ...(description ? { description } : {}) }
        : null;
    })
    .filter((option): option is LifeBranchOption => Boolean(option));
}

function normalizeQuestions(value: unknown): LifeBranchQuestion[] {
  if (!Array.isArray(value)) {
    return [];
  }

  return value
    .slice(0, 10)
    .map((item, index) => {
      const candidate = asRecord(item);
      const question = cleanText(candidate?.question);
      const reason = cleanText(candidate?.reason);
      const answerType = normalizeAnswerType(candidate?.answerType);
      const choices = stringArray(candidate?.choices, 6);

      return question
        ? {
            id: cleanText(candidate?.id) || `q${index + 1}`,
            question,
            reason: reason || "帮助还原当时的真实处境。",
            answerType,
            ...(choices.length > 0 ? { choices } : {}),
          }
        : null;
    })
    .filter((question): question is LifeBranchQuestion => Boolean(question));
}

function normalizePastPersona(value: unknown): PastPersona | null {
  const candidate = asRecord(value);

  if (!candidate) {
    return null;
  }

  const summary = cleanText(candidate.summary);
  const pastTraits = normalizePastTraits(candidate.pastTraits);

  if (!summary || pastTraits.length === 0) {
    return null;
  }

  return {
    summary,
    lifeStage: cleanText(candidate.lifeStage) || "unknown",
    confirmedFacts: stringArray(candidate.confirmedFacts, 16),
    pastTraits,
    coreNeeds: stringArray(candidate.coreNeeds, 10),
    importantRelationships: stringArray(candidate.importantRelationships, 10),
    environment: stringArray(candidate.environment, 10),
    decisionStyle: cleanText(candidate.decisionStyle) || "unknown",
    mainFear: cleanText(candidate.mainFear) || "unknown",
    mainDesire: cleanText(candidate.mainDesire) || "unknown",
    constraints: stringArray(candidate.constraints, 12),
    unknownAreas: stringArray(candidate.unknownAreas, 12),
  };
}

function normalizePastTraits(value: unknown): PastPersonaTrait[] {
  if (!Array.isArray(value)) {
    return [];
  }

  return value
    .slice(0, 12)
    .map((item) => {
      const candidate = asRecord(item);
      const trait = cleanText(candidate?.trait);

      return trait
        ? {
            trait,
            level: cleanText(candidate?.level) || "unknown",
            confidence: normalizeConfidence(candidate?.confidence),
            evidence: stringArray(candidate?.evidence, 8),
          }
        : null;
    })
    .filter((trait): trait is PastPersonaTrait => Boolean(trait));
}

function normalizeBranchBasePersona(
  value: unknown,
  branch: LifeBranch,
): BranchBasePersona | null {
  const candidate = asRecord(value);
  const identity = asRecord(candidate?.identityAtBranch);

  if (!candidate || !identity) {
    return null;
  }

  const confirmedTraits = stringArray(candidate.confirmedTraits, 12);
  const stableTraits = normalizeStableTraits(candidate.stableTraits);
  const pastSpecificTraits = stringArray(candidate.pastSpecificTraits, 12);

  if (confirmedTraits.length + stableTraits.length + pastSpecificTraits.length < 3) {
    return null;
  }

  return {
    branchDate: branch.branchDate,
    ageAtBranch: branch.ageAtBranch,
    identityAtBranch: {
      lifeStage: cleanText(identity.lifeStage) || "unknown",
      environment: stringArray(identity.environment, 10),
      importantRelationships: stringArray(identity.importantRelationships, 10),
      resources: stringArray(identity.resources, 10),
      constraints: stringArray(identity.constraints, 10),
    },
    confirmedTraits,
    stableTraits,
    pastSpecificTraits,
    coreNeeds: stringArray(candidate.coreNeeds, 10),
    decisionPattern: cleanText(candidate.decisionPattern) || "unknown",
    mainFear: cleanText(candidate.mainFear) || "unknown",
    mainDesire: cleanText(candidate.mainDesire) || "unknown",
    futureInformationBlacklist: stringArray(
      candidate.futureInformationBlacklist,
      20,
    ),
    unknownAreas: stringArray(candidate.unknownAreas, 12),
  };
}

function normalizeStableTraits(value: unknown): StableBranchTrait[] {
  if (!Array.isArray(value)) {
    return [];
  }

  return value
    .slice(0, 10)
    .map((item) => {
      const candidate = asRecord(item);
      const trait = cleanText(candidate?.trait);

      return trait
        ? {
            trait,
            confidence: normalizeConfidence(candidate?.confidence),
            evidence: stringArray(candidate?.evidence, 8),
          }
        : null;
    })
    .filter((trait): trait is StableBranchTrait => Boolean(trait));
}

function normalizeInitialWorld(value: InitialWorldResponse) {
  const state = asRecord(value.initialWorldState);
  const openingNarrative = cleanText(value.openingNarrative);
  const events = normalizeEvents(value.events);

  if (!state || openingNarrative.length < 120 || events.length < 2) {
    return null;
  }

  const initialWorldState: InitialWorldState = {
    location: cleanText(state.location) || "unknown",
    educationOrCareer: cleanText(state.educationOrCareer) || "unknown",
    familyState: cleanText(state.familyState) || "unknown",
    relationshipState: cleanText(state.relationshipState) || "unknown",
    financialState: cleanText(state.financialState) || "unknown",
    socialState: cleanText(state.socialState) || "unknown",
    emotionalState: cleanText(state.emotionalState) || "unknown",
    primaryGoal: cleanText(state.primaryGoal) || "unknown",
    primaryConflict: cleanText(state.primaryConflict) || "unknown",
    unresolvedQuestions: stringArray(state.unresolvedQuestions, 10),
  };

  return { initialWorldState, openingNarrative, events };
}

function normalizeEvents(value: unknown): LifeBranchEvent[] {
  if (!Array.isArray(value)) {
    return [];
  }

  return value
    .slice(0, 3)
    .map((item) => {
      const candidate = asRecord(item);
      const title = cleanText(candidate?.title);
      const description = cleanText(candidate?.description);

      return title && description
        ? {
            id: `event_${randomUUID().replace(/-/g, "").slice(0, 12)}`,
            date: cleanText(candidate?.date) || "分叉后的某个时刻",
            title,
            description,
            dimensions: stringArray(candidate?.dimensions, 5),
          }
        : null;
    })
    .filter((event): event is LifeBranchEvent => Boolean(event));
}

function normalizeAnswerType(value: unknown): LifeBranchQuestion["answerType"] {
  return value === "single_choice" || value === "multi_choice" ? value : "text";
}

function normalizeConfidence(value: unknown): "high" | "medium" | "low" {
  return value === "high" || value === "low" ? value : "medium";
}

function stringArray(value: unknown, maxLength: number) {
  if (!Array.isArray(value)) {
    return [];
  }

  return value
    .map(cleanText)
    .filter(Boolean)
    .slice(0, maxLength);
}

function asRecord(value: unknown): Record<string, unknown> | null {
  return typeof value === "object" && value !== null && !Array.isArray(value)
    ? (value as Record<string, unknown>)
    : null;
}

function cleanText(value: unknown) {
  return typeof value === "string" ? value.trim() : "";
}

function truncateText(value: string, maxLength: number) {
  const normalized = value.replace(/\s+/g, " ").trim();

  return normalized.length > maxLength
    ? `${normalized.slice(0, maxLength)}...`
    : normalized;
}
