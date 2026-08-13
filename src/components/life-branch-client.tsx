"use client";

import { useEffect, useMemo, useState } from "react";
import { useRouter } from "next/navigation";
import {
  ArrowLeft,
  ArrowRight,
  Check,
  ChevronRight,
  Clock3,
  GitFork,
  Loader2,
  Plus,
  RotateCcw,
  Sparkles,
  Trash2,
} from "lucide-react";
import { PageHeader } from "@/components/page-header";
import { Button } from "@/components/ui/button";
import { fetchWithLocalUser } from "@/lib/local-user-client";
import { cn } from "@/lib/utils";
import type {
  BranchBasePersona,
  LifeBranch,
  LifeBranchOption,
  LifeBranchQuestion,
} from "@/lib/life-branch-types";

type BranchForm = {
  branchDate: string;
  ageAtBranch: string;
  decisionTitle: string;
  decisionContext: string;
  decisionImportance: string;
  realChoiceId: string;
  parallelChoiceId: string;
};

const emptyForm: BranchForm = {
  branchDate: "",
  ageAtBranch: "",
  decisionTitle: "",
  decisionContext: "",
  decisionImportance: "",
  realChoiceId: "",
  parallelChoiceId: "",
};

const initialOptions: LifeBranchOption[] = [
  { id: "option_a", title: "", description: "" },
  { id: "option_b", title: "", description: "" },
];

const stepMeta = [
  ["01", "回到那个选择"],
  ["02", "寻找当时的你"],
  ["03", "找到那时的你"],
  ["04", "另一条人生"],
] as const;

const fieldClass =
  "w-full rounded-2xl border border-white/12 bg-[#090D19]/72 px-4 py-3.5 text-sm text-[#F4EFE7] outline-none transition placeholder:text-[#596273] focus:border-[#D8B46A]/50 focus:ring-4 focus:ring-[#D8B46A]/10";

export function LifeBranchClient() {
  const router = useRouter();
  const [step, setStep] = useState(1);
  const [form, setForm] = useState<BranchForm>(emptyForm);
  const [options, setOptions] = useState<LifeBranchOption[]>(initialOptions);
  const [branch, setBranch] = useState<LifeBranch | null>(null);
  const [questions, setQuestions] = useState<LifeBranchQuestion[]>([]);
  const [branches, setBranches] = useState<LifeBranch[]>([]);
  const [validatedSummary, setValidatedSummary] = useState("");
  const [coreStates, setCoreStates] = useState<string[]>([]);
  const [unknownAreas, setUnknownAreas] = useState<string[]>([]);
  const [loading, setLoading] = useState("");
  const [error, setError] = useState("");

  useEffect(() => {
    void loadBranches();
  }, []);

  const realChoice = useMemo(
    () => options.find((option) => option.id === form.realChoiceId),
    [form.realChoiceId, options],
  );
  const parallelChoice = useMemo(
    () => options.find((option) => option.id === form.parallelChoiceId),
    [form.parallelChoiceId, options],
  );

  async function loadBranches() {
    try {
      const response = await fetchWithLocalUser("/api/life-branch");

      if (!response.ok) {
        return;
      }

      const data = (await response.json()) as { branches?: LifeBranch[] };
      setBranches(Array.isArray(data.branches) ? data.branches : []);
    } catch {}
  }

  function updateForm<Key extends keyof BranchForm>(key: Key, value: BranchForm[Key]) {
    setForm((current) => ({ ...current, [key]: value }));
  }

  function updateOption(index: number, patch: Partial<LifeBranchOption>) {
    setOptions((current) =>
      current.map((option, optionIndex) =>
        optionIndex === index ? { ...option, ...patch } : option,
      ),
    );
  }

  function addOption() {
    if (options.length >= 5) {
      return;
    }

    setOptions((current) => [
      ...current,
      {
        id: `option_${Date.now().toString(36)}`,
        title: "",
        description: "",
      },
    ]);
  }

  function removeOption(index: number) {
    if (options.length <= 2) {
      return;
    }

    const removed = options[index];
    setOptions((current) => current.filter((_, optionIndex) => optionIndex !== index));
    setForm((current) => ({
      ...current,
      realChoiceId:
        current.realChoiceId === removed.id ? "" : current.realChoiceId,
      parallelChoiceId:
        current.parallelChoiceId === removed.id ? "" : current.parallelChoiceId,
    }));
  }

  async function createBranchAndQuestions() {
    setError("");
    setLoading("正在保存这个选择…");

    try {
      const createResponse = await fetchWithLocalUser("/api/life-branch", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          ...form,
          ageAtBranch: form.ageAtBranch ? Number(form.ageAtBranch) : undefined,
          options,
        }),
      });
      const createData = (await createResponse.json()) as {
        branch?: LifeBranch;
        error?: string;
      };

      if (!createResponse.ok || !createData.branch) {
        throw new Error(createData.error || "人生分叉暂时无法保存。");
      }

      setBranch(createData.branch);
      setLoading("正在寻找那时的你…");
      const questionsResponse = await fetchWithLocalUser(
        "/api/life-branch/questions",
        {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({ branchId: createData.branch.id }),
        },
      );
      const questionsData = (await questionsResponse.json()) as {
        branch?: LifeBranch;
        questions?: LifeBranchQuestion[];
        error?: string;
      };

      if (!questionsResponse.ok || !Array.isArray(questionsData.questions)) {
        throw new Error(questionsData.error || "寻找过去的提问暂时没有生成。");
      }

      setBranch(questionsData.branch ?? createData.branch);
      setQuestions(questionsData.questions);
      setStep(2);
      await loadBranches();
    } catch (caught) {
      setError(toErrorMessage(caught));
    } finally {
      setLoading("");
    }
  }

  function answerQuestion(questionId: string, answer: string) {
    setQuestions((current) =>
      current.map((question) =>
        question.id === questionId ? { ...question, answer } : question,
      ),
    );
  }

  async function distillAndCalibrate() {
    if (!branch) {
      return;
    }

    setError("");
    setLoading("正在还原那时的你…");

    try {
      const pastResponse = await fetchWithLocalUser(
        "/api/life-branch/past-persona",
        {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({
            branchId: branch.id,
            answers: questions.map((question) => ({
              id: question.id,
              answer: question.answer,
            })),
          }),
        },
      );
      const pastData = (await pastResponse.json()) as {
        branch?: LifeBranch;
        error?: string;
      };

      if (!pastResponse.ok || !pastData.branch) {
        throw new Error(pastData.error || "过去人格暂时没有生成。");
      }

      setBranch(pastData.branch);
      setLoading("正在用今天的你校验长期特质…");
      const calibrateResponse = await fetchWithLocalUser(
        "/api/life-branch/calibrate",
        {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({ branchId: branch.id }),
        },
      );
      const calibrateData = (await calibrateResponse.json()) as {
        branch?: LifeBranch;
        error?: string;
      };

      if (!calibrateResponse.ok || !calibrateData.branch?.branchBasePersona) {
        throw new Error(calibrateData.error || "时间校验暂时没有完成。");
      }

      setBranch(calibrateData.branch);
      preparePersonaConfirmation(calibrateData.branch);
      setStep(3);
      await loadBranches();
    } catch (caught) {
      setError(toErrorMessage(caught));
    } finally {
      setLoading("");
    }
  }

  function preparePersonaConfirmation(nextBranch: LifeBranch) {
    const base = nextBranch.branchBasePersona;
    const states = base ? deriveCoreStates(base) : [];

    setValidatedSummary(nextBranch.pastPersona?.summary ?? "");
    setCoreStates(states);
    setUnknownAreas(base?.unknownAreas.slice(0, 6) ?? []);
  }

  async function confirmPersona() {
    if (!branch) {
      return;
    }

    setError("");
    setLoading("正在保存你确认的过去人格…");

    try {
      const response = await fetchWithLocalUser(
        "/api/life-branch/confirm-persona",
        {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({
            branchId: branch.id,
            summary: validatedSummary,
            coreStates,
            unknownAreas,
          }),
        },
      );
      const data = (await response.json()) as { branch?: LifeBranch; error?: string };

      if (!response.ok || !data.branch) {
        throw new Error(data.error || "过去人格暂时没有保存。");
      }

      setBranch(data.branch);
      setStep(4);
      await loadBranches();
    } catch (caught) {
      setError(toErrorMessage(caught));
    } finally {
      setLoading("");
    }
  }

  async function createWorld() {
    if (!branch) {
      return;
    }

    setError("");
    setLoading("新的选择正在成为第一幕…");

    try {
      const response = await fetchWithLocalUser(
        "/api/life-branch/create-world",
        {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({ branchId: branch.id }),
        },
      );
      const data = (await response.json()) as { branch?: LifeBranch; error?: string };

      if (!response.ok || !data.branch) {
        throw new Error(data.error || "另一条人生暂时没有生成。");
      }

      router.push(`/life-branch/${data.branch.id}`);
    } catch (caught) {
      setError(toErrorMessage(caught));
      setLoading("");
    }
  }

  function resumeBranch(saved: LifeBranch) {
    if (saved.status === "world_created") {
      router.push(`/life-branch/${saved.id}`);
      return;
    }

    setBranch(saved);
    setForm({
      branchDate: saved.branchDate,
      ageAtBranch: saved.ageAtBranch?.toString() ?? "",
      decisionTitle: saved.decision.title,
      decisionContext: saved.decision.context,
      decisionImportance: saved.decision.importance ?? "",
      realChoiceId: saved.realChoiceId,
      parallelChoiceId: saved.parallelChoiceId,
    });
    setOptions(saved.options);
    setQuestions(saved.questions);
    setError("");

    if (saved.status === "persona_confirmed") {
      setValidatedSummary(saved.userValidatedPastPersona?.summary ?? "");
      setCoreStates(saved.userValidatedPastPersona?.coreStates ?? []);
      setUnknownAreas(saved.userValidatedPastPersona?.unknownAreas ?? []);
      setStep(4);
    } else if (saved.branchBasePersona) {
      preparePersonaConfirmation(saved);
      setStep(3);
    } else if (saved.questions.length >= 6) {
      setStep(2);
    } else {
      setStep(1);
    }

    window.scrollTo({ top: 0, behavior: "smooth" });
  }

  function resetFlow() {
    setStep(1);
    setForm(emptyForm);
    setOptions(initialOptions);
    setBranch(null);
    setQuestions([]);
    setValidatedSummary("");
    setCoreStates([]);
    setUnknownAreas([]);
    setError("");
  }

  return (
    <div className="mx-auto w-full max-w-6xl">
      <PageHeader
        eyebrow="Life Branch V1"
        title="回到一个你曾经认真犹豫过的瞬间"
        description="现实中的你已经做出了选择。现在，让另一个你走向那条没有被选择的路。"
      >
        {branch ? (
          <Button variant="glass" onClick={resetFlow} disabled={Boolean(loading)}>
            <RotateCcw />
            新建分叉
          </Button>
        ) : null}
      </PageHeader>

      <StepRail currentStep={step} />

      <div className="mt-7 rounded-[2rem] border border-white/12 bg-[#080C18]/68 p-5 shadow-[0_28px_100px_rgba(0,0,0,0.32)] backdrop-blur-2xl sm:p-8 lg:p-10">
        {step === 1 ? (
          <StepOne
            form={form}
            options={options}
            realChoice={realChoice}
            parallelChoice={parallelChoice}
            updateForm={updateForm}
            updateOption={updateOption}
            addOption={addOption}
            removeOption={removeOption}
            submit={createBranchAndQuestions}
            loading={loading}
          />
        ) : null}
        {step === 2 ? (
          <StepTwo
            branch={branch}
            questions={questions}
            answerQuestion={answerQuestion}
            back={() => setStep(1)}
            submit={distillAndCalibrate}
            loading={loading}
          />
        ) : null}
        {step === 3 && branch ? (
          <StepThree
            branch={branch}
            summary={validatedSummary}
            coreStates={coreStates}
            unknownAreas={unknownAreas}
            setSummary={setValidatedSummary}
            setCoreStates={setCoreStates}
            back={() => setStep(2)}
            submit={confirmPersona}
            loading={loading}
          />
        ) : null}
        {step === 4 && branch ? (
          <StepFour branch={branch} submit={createWorld} loading={loading} />
        ) : null}

        {error ? (
          <div className="mt-6 rounded-2xl border border-[#D8A7B1]/35 bg-[#D8A7B1]/10 px-5 py-4 text-sm leading-6 text-[#F3CED5]">
            {error}
          </div>
        ) : null}
      </div>

      {branches.length > 0 ? (
        <section className="mt-8 pb-6">
          <div className="mb-4 flex items-center gap-3">
            <Clock3 className="size-4 text-[#D8B46A]" />
            <h2 className="text-lg font-semibold text-[#F4EFE7]">已经留下的人生分叉</h2>
          </div>
          <div className="grid gap-3 md:grid-cols-2">
            {branches.map((saved) => (
              <button
                key={saved.id}
                type="button"
                onClick={() => resumeBranch(saved)}
                className="group flex items-center justify-between gap-4 rounded-3xl border border-white/10 bg-white/[0.045] p-5 text-left transition hover:-translate-y-0.5 hover:border-[#D8B46A]/35 hover:bg-white/[0.07]"
              >
                <span className="min-w-0">
                  <span className="block text-xs uppercase tracking-[0.2em] text-[#D8B46A]">
                    {formatBranchDate(saved.branchDate)} · {saved.ageAtBranch ?? "?"} 岁
                  </span>
                  <span className="mt-2 block truncate font-medium text-[#F4EFE7]">
                    {saved.decision.title}
                  </span>
                  <span className="mt-1 block text-xs text-[#7F899B]">
                    {statusLabel(saved.status)}
                  </span>
                </span>
                <ChevronRight className="size-5 shrink-0 text-[#596273] transition group-hover:translate-x-1 group-hover:text-[#D8B46A]" />
              </button>
            ))}
          </div>
        </section>
      ) : null}

      <p className="pb-8 pt-5 text-center text-xs leading-6 text-[#687284]">
        这不是对未来的预测，而是一种基于你的经历、人格与选择生成的可能人生。
      </p>
    </div>
  );
}

function StepRail({ currentStep }: { currentStep: number }) {
  return (
    <ol className="grid grid-cols-2 gap-2 sm:grid-cols-4">
      {stepMeta.map(([number, label], index) => {
        const active = currentStep === index + 1;
        const completed = currentStep > index + 1;

        return (
          <li
            key={number}
            className={cn(
              "flex items-center gap-3 rounded-2xl border px-4 py-3 transition",
              active
                ? "border-[#D8B46A]/40 bg-[#D8B46A]/12 text-[#FFF4D8]"
                : completed
                  ? "border-white/12 bg-white/[0.055] text-[#C8CFD9]"
                  : "border-white/[0.07] bg-white/[0.025] text-[#626C7D]",
            )}
          >
            <span
              className={cn(
                "grid size-8 shrink-0 place-items-center rounded-full border text-xs",
                active || completed
                  ? "border-[#D8B46A]/35 bg-[#D8B46A]/12"
                  : "border-white/10",
              )}
            >
              {completed ? <Check className="size-3.5" /> : number}
            </span>
            <span className="text-xs font-medium sm:text-sm">{label}</span>
          </li>
        );
      })}
    </ol>
  );
}

function StepOne({
  form,
  options,
  realChoice,
  parallelChoice,
  updateForm,
  updateOption,
  addOption,
  removeOption,
  submit,
  loading,
}: {
  form: BranchForm;
  options: LifeBranchOption[];
  realChoice?: LifeBranchOption;
  parallelChoice?: LifeBranchOption;
  updateForm: <Key extends keyof BranchForm>(key: Key, value: BranchForm[Key]) => void;
  updateOption: (index: number, patch: Partial<LifeBranchOption>) => void;
  addOption: () => void;
  removeOption: (index: number) => void;
  submit: () => void;
  loading: string;
}) {
  return (
    <div>
      <SectionIntro number="1 / 4" title="回到那个选择" description="先只还原事实。这里不会替你决定哪条路更好。" />
      <div className="mt-8 grid gap-6 lg:grid-cols-[0.78fr_1.22fr]">
        <div className="space-y-5">
          <Field label="分叉时间">
            <input
              type="month"
              value={form.branchDate}
              onChange={(event) => updateForm("branchDate", event.target.value)}
              className={fieldClass}
            />
          </Field>
          <Field label="当时年龄" hint="有注册出生日期时系统会自动校准">
            <input
              type="number"
              min={0}
              max={120}
              value={form.ageAtBranch}
              onChange={(event) => updateForm("ageAtBranch", event.target.value)}
              placeholder="例如 10 或 24"
              className={fieldClass}
            />
          </Field>
          <Field label="那个重大选择">
            <input
              value={form.decisionTitle}
              onChange={(event) => updateForm("decisionTitle", event.target.value)}
              placeholder="例如：大学去哪个城市"
              className={fieldClass}
            />
          </Field>
          <Field label="当时发生了什么">
            <textarea
              value={form.decisionContext}
              onChange={(event) => updateForm("decisionContext", event.target.value)}
              placeholder="写下当时的环境、关系、压力和你知道的事实。"
              rows={5}
              className={fieldClass}
            />
          </Field>
          <Field label="为什么重要" hint="选填">
            <textarea
              value={form.decisionImportance}
              onChange={(event) => updateForm("decisionImportance", event.target.value)}
              placeholder="这件事可能改变了什么？"
              rows={3}
              className={fieldClass}
            />
          </Field>
        </div>

        <div>
          <div className="flex items-end justify-between gap-4">
            <div>
              <h3 className="text-lg font-semibold text-[#F4EFE7]">当时有哪些路</h3>
              <p className="mt-1 text-sm text-[#7F899B]">由你创建 2～5 个真实选项。</p>
            </div>
            <Button variant="glass" size="sm" onClick={addOption} disabled={options.length >= 5}>
              <Plus />
              增加选项
            </Button>
          </div>

          <div className="mt-5 space-y-3">
            {options.map((option, index) => (
              <div
                key={option.id}
                className="rounded-3xl border border-white/10 bg-white/[0.035] p-4"
              >
                <div className="flex items-center gap-3">
                  <span className="grid size-9 shrink-0 place-items-center rounded-full border border-[#D8B46A]/30 bg-[#D8B46A]/10 text-xs font-semibold text-[#D8B46A]">
                    {String.fromCharCode(65 + index)}
                  </span>
                  <input
                    value={option.title}
                    onChange={(event) => updateOption(index, { title: event.target.value })}
                    placeholder="这条路叫什么"
                    className={fieldClass}
                  />
                  <button
                    type="button"
                    onClick={() => removeOption(index)}
                    disabled={options.length <= 2}
                    className="grid size-10 shrink-0 place-items-center rounded-full text-[#6F7787] transition hover:bg-white/[0.07] hover:text-[#D8A7B1] disabled:opacity-30"
                    aria-label={`删除选项 ${index + 1}`}
                  >
                    <Trash2 className="size-4" />
                  </button>
                </div>
                <input
                  value={option.description ?? ""}
                  onChange={(event) => updateOption(index, { description: event.target.value })}
                  placeholder="补充这条路当时意味着什么（选填）"
                  className={cn(fieldClass, "mt-3")}
                />
                <div className="mt-3 grid grid-cols-2 gap-2">
                  <ChoiceMarker
                    active={form.realChoiceId === option.id}
                    onClick={() => updateForm("realChoiceId", option.id)}
                    label="现实中的我"
                  />
                  <ChoiceMarker
                    active={form.parallelChoiceId === option.id}
                    onClick={() => updateForm("parallelChoiceId", option.id)}
                    label="屏幕里的我"
                  />
                </div>
              </div>
            ))}
          </div>

          <div className="mt-5 grid gap-3 sm:grid-cols-2">
            <ChoiceSummary label="现实中的你" value={realChoice?.title} tone="real" />
            <ChoiceSummary label="屏幕里的你" value={parallelChoice?.title} tone="parallel" />
          </div>

          <Button
            variant="premium"
            size="lg"
            onClick={submit}
            disabled={Boolean(loading)}
            className="mt-6 w-full"
          >
            {loading ? <Loader2 className="animate-spin" /> : <Sparkles />}
            {loading || "寻找那时的我"}
            {!loading ? <ArrowRight /> : null}
          </Button>
        </div>
      </div>
    </div>
  );
}

function StepTwo({
  branch,
  questions,
  answerQuestion,
  back,
  submit,
  loading,
}: {
  branch: LifeBranch | null;
  questions: LifeBranchQuestion[];
  answerQuestion: (id: string, answer: string) => void;
  back: () => void;
  submit: () => void;
  loading: string;
}) {
  const answered = questions.filter((question) => question.answer?.trim()).length;

  return (
    <div>
      <SectionIntro
        number="2 / 4"
        title="寻找当时的你"
        description={`${formatBranchDate(branch?.branchDate ?? "")} · ${branch?.ageAtBranch ?? "?"} 岁。请尽量以当时的眼光回答，而不是今天回看过去的结论。`}
      />
      <div className="mt-7 flex items-center justify-between rounded-2xl border border-white/10 bg-white/[0.035] px-5 py-4">
        <span className="text-sm text-[#AAB4C3]">简易过去人格蒸馏</span>
        <span className="text-sm font-medium text-[#D8B46A]">
          {answered} / {questions.length}
        </span>
      </div>
      <div className="mt-5 space-y-4">
        {questions.map((question, index) => (
          <div
            key={question.id}
            className="rounded-3xl border border-white/10 bg-white/[0.035] p-5 sm:p-6"
          >
            <div className="flex gap-4">
              <span className="grid size-9 shrink-0 place-items-center rounded-full border border-[#D8B46A]/28 bg-[#D8B46A]/10 text-xs text-[#D8B46A]">
                {index + 1}
              </span>
              <div className="min-w-0 flex-1">
                <p className="font-medium leading-7 text-[#F4EFE7]">{question.question}</p>
                <p className="mt-1 text-xs leading-5 text-[#6F7787]">{question.reason}</p>
                {question.choices?.length ? (
                  <p className="mt-3 text-xs text-[#9AA4B4]">
                    可以参考：{question.choices.join(" / ")}
                  </p>
                ) : null}
                <textarea
                  value={question.answer ?? ""}
                  onChange={(event) => answerQuestion(question.id, event.target.value)}
                  placeholder="用当时的感受和事实回答…"
                  rows={3}
                  className={cn(fieldClass, "mt-4")}
                />
              </div>
            </div>
          </div>
        ))}
      </div>
      <div className="mt-7 flex flex-col-reverse gap-3 sm:flex-row sm:justify-between">
        <Button variant="ghost" onClick={back} disabled={Boolean(loading)}>
          <ArrowLeft />
          返回修改分叉
        </Button>
        <Button
          variant="premium"
          size="lg"
          onClick={submit}
          disabled={Boolean(loading) || answered < 6}
        >
          {loading ? <Loader2 className="animate-spin" /> : <Sparkles />}
          {loading || "还原那时的我"}
        </Button>
      </div>
    </div>
  );
}

function StepThree({
  branch,
  summary,
  coreStates,
  unknownAreas,
  setSummary,
  setCoreStates,
  back,
  submit,
  loading,
}: {
  branch: LifeBranch;
  summary: string;
  coreStates: string[];
  unknownAreas: string[];
  setSummary: (value: string) => void;
  setCoreStates: (value: string[]) => void;
  back: () => void;
  submit: () => void;
  loading: string;
}) {
  return (
    <div>
      <SectionIntro
        number="3 / 4"
        title="我们找到那时的你了"
        description={`${formatBranchDate(branch.branchDate)} · ${branch.ageAtBranch ?? "?"} 岁。下面的文字可以修改，你的确认优先于模型推断。`}
      />
      <div className="mt-8 grid gap-6 lg:grid-cols-[1.12fr_0.88fr]">
        <div className="rounded-3xl border border-[#D8B46A]/24 bg-[#D8B46A]/[0.065] p-5 sm:p-7">
          <Field label="那时的我">
            <textarea
              value={summary}
              onChange={(event) => setSummary(event.target.value)}
              rows={5}
              className={fieldClass}
            />
          </Field>
          <div className="mt-6">
            <p className="text-sm font-medium text-[#F4EFE7]">核心状态</p>
            <div className="mt-3 space-y-2">
              {coreStates.map((state, index) => (
                <div key={index} className="flex items-center gap-2">
                  <span className="size-1.5 shrink-0 rounded-full bg-[#D8B46A]" />
                  <input
                    value={state}
                    onChange={(event) =>
                      setCoreStates(
                        coreStates.map((item, itemIndex) =>
                          itemIndex === index ? event.target.value : item,
                        ),
                      )
                    }
                    className={fieldClass}
                  />
                </div>
              ))}
            </div>
          </div>
        </div>
        <div className="space-y-4">
          <div className="rounded-3xl border border-white/10 bg-white/[0.035] p-5">
            <p className="text-xs uppercase tracking-[0.2em] text-[#8B7CF6]">时间校验</p>
            <p className="mt-3 text-sm leading-7 text-[#AAB4C3]">
              今天的完整人格只用于寻找长期稳定特质。后来发生的职业、城市、关系和成果不会被倒灌回过去。
            </p>
          </div>
          <div className="rounded-3xl border border-white/10 bg-white/[0.035] p-5">
            <p className="text-sm font-medium text-[#F4EFE7]">我们还不知道</p>
            <ul className="mt-3 space-y-2 text-sm leading-6 text-[#8993A4]">
              {unknownAreas.length ? (
                unknownAreas.map((item) => <li key={item}>· {item}</li>)
              ) : (
                <li>· 暂时没有需要特别标记的未知区域</li>
              )}
            </ul>
          </div>
        </div>
      </div>
      <div className="mt-7 flex flex-col-reverse gap-3 sm:flex-row sm:justify-between">
        <Button variant="ghost" onClick={back} disabled={Boolean(loading)}>
          <ArrowLeft />
          返回补充问题
        </Button>
        <Button
          variant="premium"
          size="lg"
          onClick={submit}
          disabled={Boolean(loading) || !summary.trim() || coreStates.filter(Boolean).length < 3}
        >
          {loading ? <Loader2 className="animate-spin" /> : <Check />}
          {loading || "这就是那时的我"}
        </Button>
      </div>
    </div>
  );
}

function StepFour({
  branch,
  submit,
  loading,
}: {
  branch: LifeBranch;
  submit: () => void;
  loading: string;
}) {
  const real = branch.options.find((option) => option.id === branch.realChoiceId);
  const parallel = branch.options.find((option) => option.id === branch.parallelChoiceId);

  return (
    <div className="py-3 text-center sm:py-8">
      <div className="mx-auto grid size-20 place-items-center rounded-full border border-[#D8B46A]/35 bg-[radial-gradient(circle,rgba(216,180,106,0.22),rgba(139,124,246,0.08))] shadow-[0_0_70px_rgba(216,180,106,0.18)]">
        <GitFork className="size-8 text-[#FFF4D8]" />
      </div>
      <p className="mt-6 text-xs uppercase tracking-[0.28em] text-[#D8B46A]">4 / 4</p>
      <h2 className="mt-3 text-3xl font-semibold text-[#F4EFE7] sm:text-4xl">
        让另一个我走下去
      </h2>
      <p className="mx-auto mt-4 max-w-2xl text-sm leading-7 text-[#9AA4B4] sm:text-base">
        从 {formatBranchDate(branch.branchDate)} 开始，那个被你确认过的自己，会先走进新选择发生后的第一段生活。
      </p>
      <div className="mx-auto mt-8 grid max-w-3xl gap-3 text-left sm:grid-cols-[1fr_auto_1fr] sm:items-center">
        <ChoiceSummary label="现实中的你" value={real?.title} tone="real" />
        <ArrowRight className="mx-auto hidden size-5 text-[#596273] sm:block" />
        <ChoiceSummary label="屏幕里的你" value={parallel?.title} tone="parallel" />
      </div>
      <Button
        variant="premium"
        size="lg"
        onClick={submit}
        disabled={Boolean(loading)}
        className="mt-9 min-w-64"
      >
        {loading ? <Loader2 className="animate-spin" /> : <Sparkles />}
        {loading || "让另一个我走下去"}
        {!loading ? <ArrowRight /> : null}
      </Button>
      <p className="mt-5 text-xs text-[#657083]">只生成第一幕与最初 2～3 个重大节点。</p>
    </div>
  );
}

function Field({
  label,
  hint,
  children,
}: {
  label: string;
  hint?: string;
  children: React.ReactNode;
}) {
  return (
    <label className="block">
      <span className="mb-2 flex items-center justify-between gap-3 text-sm font-medium text-[#D9DEE6]">
        {label}
        {hint ? <span className="text-xs font-normal text-[#626C7D]">{hint}</span> : null}
      </span>
      {children}
    </label>
  );
}

function SectionIntro({
  number,
  title,
  description,
}: {
  number: string;
  title: string;
  description: string;
}) {
  return (
    <div>
      <p className="text-xs uppercase tracking-[0.26em] text-[#D8B46A]">{number}</p>
      <h2 className="mt-2 text-2xl font-semibold text-[#F4EFE7] sm:text-3xl">{title}</h2>
      <p className="mt-3 max-w-3xl text-sm leading-7 text-[#8993A4]">{description}</p>
    </div>
  );
}

function ChoiceMarker({
  active,
  onClick,
  label,
}: {
  active: boolean;
  onClick: () => void;
  label: string;
}) {
  return (
    <button
      type="button"
      onClick={onClick}
      className={cn(
        "rounded-xl border px-3 py-2 text-xs transition",
        active
          ? "border-[#D8B46A]/45 bg-[#D8B46A]/14 text-[#FFF4D8]"
          : "border-white/10 bg-white/[0.025] text-[#747E8E] hover:border-white/20",
      )}
    >
      {active ? "✓ " : ""}
      {label}
    </button>
  );
}

function ChoiceSummary({
  label,
  value,
  tone,
}: {
  label: string;
  value?: string;
  tone: "real" | "parallel";
}) {
  return (
    <div
      className={cn(
        "rounded-2xl border p-4",
        tone === "real"
          ? "border-white/10 bg-white/[0.035]"
          : "border-[#8B7CF6]/28 bg-[#8B7CF6]/[0.075]",
      )}
    >
      <p className="text-xs text-[#6F7787]">{label}</p>
      <p className="mt-1.5 min-h-6 text-sm font-medium text-[#F4EFE7]">
        {value || "尚未选择"}
      </p>
    </div>
  );
}

function deriveCoreStates(persona: BranchBasePersona) {
  const values = [
    ...persona.confirmedTraits,
    ...persona.stableTraits.map((item) => item.trait),
    ...persona.pastSpecificTraits,
    ...persona.coreNeeds.map((item) => `当时需要：${item}`),
  ];

  return [...new Set(values.filter(Boolean))].slice(0, 8);
}

function formatBranchDate(value: string) {
  const [year, month] = value.split("-");

  return year && month ? `${year}.${month}` : value;
}

function statusLabel(status: LifeBranch["status"]) {
  return {
    draft: "等待寻找过去的自己",
    questions_generated: "等待回答过去人格问题",
    past_persona_generated: "等待确认那时的自己",
    persona_confirmed: "等待创建另一条人生",
    world_created: "平行人生已经展开",
  }[status];
}

function toErrorMessage(error: unknown) {
  return error instanceof Error ? error.message : "暂时没有完成，请稍后再试一次。";
}
