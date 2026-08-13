# EchoMe Code Audit: V1 → V2

> 审计对象：`echoverse-os` 本地仓库  
> 审计日期：2026-08-12（Asia/Shanghai）  
> 方法：只读 Git 考古 + 当前完整工作树静态代码审计；未启动服务、未调用外部模型、未读取真实用户数据或密钥。  
> V1 代码基线：`e2020c69b2acce297769902ba9eaddebaee60a64`（tag `v1.0.0`）  
> V2 口径：当前 `feat/life-branch` 工作树，包括 tracked、modified、untracked 文件。

## 1. Executive Summary

1. **可以高置信度恢复 V1 的产品代码，但不能仅凭仓库唯一确认“黑客松截止瞬间”。** 最可信的 V1 代码快照是 `e2020c6`：它被 `v1.0.0` 标记，提交信息为 `chore: update v1.0 snapshot`，`package.json` 版本为 `1.0.0`，README 明确自称 V1。其后的 `9562e12` 只修改 README，产品代码与 `e2020c6` 相同。因此，对“V1 实际代码”判断为 **High**；对“精确黑客松提交点”判断为 **Medium**。
2. **当前所谓 V2 不是一个已提交、与 main 分叉的版本。** `feat/life-branch`、`main`、`origin/main` 都指向 `9562e12`，ahead/behind 均为 `0/0`。当前 V2 实际存在于工作树：35 个 tracked 文件被修改，另有 16 个 untracked 文件；Life Branch 的页面、API、核心逻辑、类型和四份 Prompt 全部尚未提交。
3. **V1 已经包含当前大部分核心产品和 AI 链路。** 在选定的 V1 快照中，200 题人格问答、四阶段 Stage Echo、Stage Profile Framework、MBTI/SBTI、最终档案、Soul/Agents Runtime Documents、人生回信、平行人生剧本、平行世界日记与寄语都已存在。当前 V2 对这些核心机制没有结构性改写；tracked diff 主要是 Echoverse → EchoMe 品牌迁移，真正新增的产品机制集中在 Life Branch 与 `life-branches.json`。
4. **当前没有统一 Context Engine。** `src/lib/ai.ts` 统一拼接三份 global prompt 与单个 module prompt，但每个 API 自己读取、截断并序列化用户数据。Context Selection 是分散在路由里的手工规则，不是共享的检索、预算、相关性或时间过滤系统。
5. **Memory 有 schema、提取 API、追加写入和简单读取，但主 UI 不会产生它。** `/api/memories/extract` 存在，Prompt 会判断与分类，程序会校验类型、importance、confidence；然而项目内没有前端或后端调用者。`/api/chat` 也不会触发它。Memory 只有 append，没有 merge、update、delete、expire、conflict、relation、correction 或长短期生命周期。
6. **Echo Room 的用户可见体验不是自由聊天。** 当前 UI 是固定 200 题问答：提交答案后本地展示下一题，并在阶段边界调用 Persona API。`/api/chat` 虽存在，但没有 UI caller；即使直接调用，它也只给模型 global prompt + `echo-room.md` + 同 mode 最近 10 条消息，不注入 Memory、Persona、Profile、Timeline 或当前 State。
7. **Life Branch 的存储隔离为 Strong，时间 Context 隔离为 Weak。** 分叉数据独立写入每用户 `life-branches.json`，没有写回主 memories、profileDocuments、conversations 或 world。可是 Calibration 会把当前全部 Profile Documents 和按 importance 取出的 60 条 Memory 交给模型，没有按 `branchDate` 过滤；`futureInformationBlacklist` 由模型根据 Prompt 生成，程序只做字符串数组归一化。未来事实隔离主要依赖 Prompt 与模型遵循。
8. **Evaluation / 回归机制不存在。** 仓库中没有 eval、测试用例、基准数据集、评分器或自动回归脚本。产品背景中对 Evaluation 的描述不能作为当前代码能力。

## 2. Repository & Git State

| 项目 | 审计结果 |
|---|---|
| Repository | `C:\Users\hb\Documents\Codex\2026-08-11\windows-github-https-github-com-srwolfhariz\echoverse-os` |
| Remote | `origin = https://github.com/srwolfhariz-prog/echoverse-os.git` |
| Current branch | `feat/life-branch` |
| HEAD | `9562e12c83d0fcccad044716514ae4863d1ef09b` |
| main | `9562e12c83d0fcccad044716514ae4863d1ef09b` |
| origin/main | `9562e12c83d0fcccad044716514ae4863d1ef09b` |
| HEAD vs main | `0 ahead / 0 behind` |
| HEAD vs origin/main | `0 ahead / 0 behind` |
| Tags | `v1.0.0 -> e2020c6`；`v1-baseline -> 9562e12` |
| Reflog | 只记录 2026-08-11 clone 与创建 `feat/life-branch`；没有可用于恢复额外历史版本的本地旧 HEAD |

审计开始时的工作树：

- 35 个已跟踪文件有修改：README、AGENTS、17 份既有 Prompt、页面/组件品牌文案、`src/lib/file-user-store.ts` 等。
- 16 个未跟踪文件：4 份 Life Branch Prompt、6 个 Life Branch API route、2 个页面、2 个组件、`life-branch.ts`、`life-branch-types.ts`。
- `git diff main...HEAD --name-only` 为空，因为分支没有提交；Life Branch **不是“已提交未 push”**，而是工作树中的本地未提交实现。
- 本报告生成后会额外出现唯一允许新增的文件：`docs/audit/EchoMe_Code_Audit_V1_to_V2.md`。

最近提交：

| Commit | 时间（+08:00） | Message | 作用 |
|---|---|---|---|
| `9562e12` | 2026-06-04 18:11:03 | Revise README for Echoverse OS features and details | 仅 README |
| `e2020c6` | 2026-06-03 23:18:30 | chore: update v1.0 snapshot | V1.0 tag；世界角色参考等最后一批 V1 增量 |
| `2715613` | 2026-06-02 21:58:40 | chore: update v1.0 app snapshot | Stage Profile、分段档案、回信建议等 |
| `7e3be5a` | 2026-05-29 14:27:26 | fix: make login state session scoped | 登录状态 session 化 |
| `cf57bc3` | 2026-05-29 02:49:56 | fix: harden file json persistence | 文件 JSON 持久化加固 |
| `ff8134c` | 2026-05-29 02:23:13 | fix: persist users with file-backed store | 主运行时从 Prisma 转为文件存储 |
| `b5100d4` | 2026-05-29 00:43:53 | chore: freeze app version 1.0.0 | 初次 V1 freeze |

## 3. Hackathon V1 Snapshot Identification

精确“黑客松结束时”无法由仓库唯一确定，因为没有提交截止时间、提交平台记录或 Demo artifact；但产品代码边界可以高置信度恢复。

| Candidate | Commit | 时间 | 依据 | Confidence |
|---|---|---|---|---|
| 1 | `e2020c69b2acce297769902ba9eaddebaee60a64` | 2026-06-03 23:18:30 +08:00 | tag `v1.0.0`；message 明确为 V1 snapshot；package version `1.0.0`；README 明确描述 V1；其后无产品代码变化 | **High（V1 产品代码）/ Medium（精确比赛截止）** |
| 2 | `9562e12c83d0fcccad044716514ae4863d1ef09b` | 2026-06-04 18:11:03 +08:00 | tag `v1-baseline`；main/origin/main 当前基线；相对 Candidate 1 只改 README | **High（同一 V1 代码）/ Medium（提交态）** |
| 3 | `271561338ddb53715287405dcbfe4dee40cf4300` | 2026-06-02 21:58:40 +08:00 | message 为 `update v1.0 app snapshot`；已含 Stage Profile、分段档案和回信建议，但缺少次日加入的世界角色参考增量 | **Medium** |

**采用结论：** 本报告以 `e2020c6` 为 V1 代码快照。若后续外部材料证明黑客松提交发生在 2026-06-04 README 修改之后，则切换到 `9562e12` 不会改变任何产品/AI代码结论。

关键历史证据：

- `e2020c6:package.json:2-9`：项目名 `echoverse-os`、版本 `1.0.0`、仅 dev/build/start/lint 脚本。
- `e2020c6:README.md:13-29`：自述 V1 MVP 流程与文件持久化。
- `git diff e2020c6..9562e12 --stat`：只有 `README.md`，8 insertions / 157 deletions。
- `git log --all --decorate`：没有 V2 commit；所有产品提交都位于 V1 tag 之前。

还需外部材料才能唯一确认黑客松边界：官方提交截止时间、提交平台记录的 commit SHA、比赛演示视频/截图/PPT、现场构建包或团队交付清单。

## 4. V1 Product Architecture

### 4.1 页面与可达能力

| 页面 | V1 用户体验 | 是否可从 UI 触发 AI |
|---|---|---|
| `/` | 产品首页与模块入口 | 否 |
| `/echo-room` | 固定 200 题的人格问答；看起来像聊天界面，但答案后展示的是题库下一题 | 是：Typology、Stage Echo、Stage Profile、最终 Profile；不是自由 Chat |
| `/profile` | 查看、编辑、重新生成并导出人格档案 | 是：Profile generation |
| `/letters` | 生成参考问题、提交现实问题、查看最多 10 封人生回信 | 是 |
| `/world` | 生成/读取平行人生剧本、逐日生成世界日记、发送寄语并延迟显示回复 | 是 |

V1 不存在 `/life-branch` 页面或 API。历史 route 列表中只有 5 个页面和 15 个 API route；`git ls-tree -r e2020c6 src/app` 无 `life-branch`。

### 4.2 真实主流程

```text
注册/登录
→ 每用户创建 profile.json / memory.json / actions.jsonl / letters.json / world.json
→ Echo Room 固定题库（45 + 50 + 70 + 35 = 200）
→ 每题答案写 localStorage + memory.json.appState
→ 到达权重/阶段边界：Typology + Stage Echo + Stage Profile Framework
→ 200 题完成：Final Profile sections + Soul/Agents runtime documents
→ 同时预生成 Parallel Life Script
→ Life Letters 使用档案/运行人格/Memory
→ Parallel World 使用档案/运行人格/Memory/Letters/历史世界状态持续生成日记
```

用户可以完成一条从注册、人格问答、档案生成、回信到平行世界日记的闭环。需要强调两条断链：

- README 所称 “Echo Room warm AI conversation” 与代码不一致：UI 没有调用 `/api/chat`。
- README 所称 “memory extraction” 与代码不一致：UI 没有调用 `/api/memories/extract`，因此标准 UI 闭环通常得到空 Memory。

Evidence：

- V1 route 清单：`e2020c6:src/app/**/page.tsx` 与 `e2020c6:src/app/api/**/route.ts`。
- 200 题边界：`e2020c6:src/lib/persona-question-bank.ts:106-135`。
- 答案并非 Chat：`e2020c6:src/components/echo-room-client.tsx:1164-1235`。
- Profile 完成入口：`e2020c6:src/components/echo-room-client.tsx:1238-1272`。
- V1 内搜索 `/api/chat`、`/api/memories/extract`：只有 API 定义，没有 UI caller。

### 4.3 用户系统

V1 有本地注册、登录、资料更新与按用户目录隔离的数据系统。客户端把 sessionStorage 中的 account ID 放入 `x-echoverse-user-id` 类本地 header（常量定义于 local session 模块），API 再通过 `requireApiUserId` 校验用户是否存在。它是本地体验型身份系统，不是远程 OAuth/云账户。

Evidence：

- `e2020c6:src/app/api/user-center/route.ts:107-217`：读取、注册、登录。
- `e2020c6:src/lib/local-user-client.ts:16-70`：sessionStorage account ID 与请求 header。
- `e2020c6:src/lib/api-auth.ts:4-17`：API 登录门禁。

## 5. V1 AI Architecture

### 5.1 共享模型 Wrapper

所有模型调用都经过 `src/lib/ai.ts`：

```text
global-system-prompt.md
+ soul-global.md
+ agents-global.md
+ 当前 module prompt
→ OpenAI-compatible chat.completions
→ 文本或 JSON object
```

`createChatReply` 接受消息数组；`createJsonCompletion` 只发送一个 system 和一个 JSON/string user message。模型、Base URL、timeout、retry、JSON response format 来自环境变量。V1 与当前 V2 的 `src/lib/ai.ts` 没有实质差异。

Evidence：`e2020c6:src/lib/ai.ts:9-65,74-115,135-217`。

### 5.2 Persona 完整链路

```text
固定题库答案
→ appState[echo_room.persona_state]
→ 达到 MBTI/SBTI 权重覆盖：/api/persona/typology
→ appState[echo_room.typology_results]
→ 到 45/95/165/200 题：/api/persona/stage-echo
→ persona-stage-echo.md → Stage Echo
→ persona-stage-profile.md → Stage Profile Framework
→ appState[echo_room.stage_echo_notes / stage_profile_frameworks]
→ /api/profile/generate
→ profile-section-generator.md（逐 section）或 profile-generator.md（fallback）
→ profileDocuments（可见 sections）
→ 程序拼装 Soul Document / Agents Document
→ profileDocuments 中的 soul / agents + memoryDocument snapshot
```

| 步骤 | 输入 | Prompt | 输出/保存 | 下游 |
|---|---|---|---|---|
| Question onboarding | 固定题、答案、题目 weights | 无 LLM | `appState.echo_room.persona_state` | Typology、Stage、Profile |
| Typology | 已完成的加权问题证据、allowed MBTI/SBTI | `persona-typology-analyzer.md` | `appState.echo_room.typology_results` | Final Profile |
| Stage Echo | 当前阶段完整答案 | `persona-stage-echo.md` | `appState.echo_room.stage_echo_notes` | Final Profile |
| Stage Framework | 当前阶段答案、要求的档案 sections | `persona-stage-profile.md` | `appState.echo_room.stage_profile_frameworks` | Final Profile |
| Final Profile | Framework、Typology、Stage Echo、答案样本、最多 80 Memory | `profile-section-generator.md`；raw fallback 用 `profile-generator.md` | `memory.json.profileDocuments`，按 section upsert | Letter、World、Life Branch（V2） |
| Runtime Persona | 已生成的可见 Profile + 前 12 条 Memory | **程序模板，不调用模型** | `soul` / `agents` 两个 profileDocuments；memoryDocument 快照 | Letter、World；不进入 Chat |

核心证据：

- `e2020c6:src/components/echo-room-client.tsx:683-817,820-930`：答案、Typology、Stage 写入和触发。
- `e2020c6:src/app/api/persona/stage-echo/route.ts:66-130,160-230`：阶段完整性、两个 Prompt、appState。
- `e2020c6:src/app/api/persona/typology/route.ts:38-110,147-174`：权重问题完整性、allowlist、保存。
- `e2020c6:src/app/api/profile/generate/route.ts:98-211,249-364,524-635`：全部输入、逐 section 生成、runtime 文档、世界剧本。
- `e2020c6:src/lib/persona-runtime.ts:24-84,87-172`：程序拼装 runtime persona，Memory 只取前 12 条。

Persona 的“更新”方式是覆盖式再生成/编辑对应 profile section，或覆盖 appState key；不存在基于新事件的持续增量 Persona 学习任务、版本图或冲突合并。

### 5.3 Memory

V1 Memory schema：

```text
id, userId, type, content, emotion?, importance?, confidence?,
sourceMessageId?, createdAt
```

允许类型：`emotion / value / life_event / career / relationship / unfinished_wish / decision_pattern / identity`。

链路（只有直接调用 API 时成立）：

```text
message + optional sourceMessageId
→ POST /api/memories/extract
→ memory-extractor.md 决定是否值得长期保存、给出分类/重要度/置信度
→ 程序过滤 type/content，clamp importance 1..10、confidence 0..1
→ createFileMemories
→ memory.json.memories 追加
```

明确不存在：Merge、Update、Delete、Expire、Conflict、Relation、Correction、Reject 状态、valid time、long-term/short-term 层级。空结果可视为 Prompt 级“不写入”，但没有独立 Reject 对象或审计状态。

Evidence：`e2020c6:src/lib/file-user-store.ts:57-67,798-850`；`e2020c6:src/lib/constants.ts:41-50`；`e2020c6:src/app/api/memories/extract/route.ts:20-89`；`e2020c6:prompts/memory-extractor.md:3-29`。

### 5.4 Conversation / Chat

V1 有 `/api/chat`，但没有 UI 入口。直接调用时：

```text
用户 message + mode
→ 保存 user conversation
→ 同 mode 最近 10 条（含刚保存消息）
→ global prompts + echo-room.md + recent messages
→ createChatReply
→ 保存 assistant conversation
```

Chat 实际不读取 Memory、Profile、Soul/Agents Persona、题库答案、Timeline、当前 world state 或 memoryDocument state。总 conversations 上限 200 条，读取时按 mode 隔离并仅取 recent 10；没有 token budget、摘要或相关性检索。

Evidence：`e2020c6:src/app/api/chat/route.ts:21-70`；`e2020c6:src/lib/file-user-store.ts:853-895`。

### 5.5 Life Letter

```text
用户 question/category
→ POST /api/letters
→ Profile Documents + recent 30 Memories
→ 程序构建 Soul/Agents Runtime Persona
→ life-letter.md
→ letter + inner_voice + referenced_memories + action
→ letters.json（最新优先，最多 10）
```

生成建议问题还会读取最近 8 封 Letter 的 question/category。API 必须确认完整档案 sections 已形成。`referenced_memories` 是模型返回的字符串集合，保存到命名为 `referencedMemoryIds` 的 JSON 字段中，但程序没有校验它们是实际 Memory ID。

Evidence：`e2020c6:src/app/api/letters/route.ts:139-260`；`e2020c6:src/app/api/letters/suggestions/route.ts:18-76`；`e2020c6:src/lib/file-user-store.ts:906-943`。

### 5.6 Parallel World

```text
完整 Profile + Runtime Persona + importance 排序的 80 Memories + 注册年龄/性别
→ parallel-life-script.md
→ appState[parallel_world.life_script]
→ 每次 World Diary：再读取 recent 30 Memories、10 Letters、5 Worlds、latest/script/life-record/wish
→ world-diary.md
→ world.json.worldStates + parallel_world.* appState
→ Wish：message + Persona + recent 30 Memories + latest world/script
→ world-wish-reply.md → 延迟可见 reply
```

世界状态连续保存：`worldStates` 最多 200 条；`parallel_world.*` appState 同时写入 `memory.json.appState` 和 `world.json.appState`。所谓 Timeline 是 AI 生成的平行世界剧情字段，不是用户可录入的现实人生 Timeline。

Evidence：

- `e2020c6:src/app/api/world/script/route.ts:28-91`。
- `e2020c6:src/lib/parallel-life-script.ts:50-100`。
- `e2020c6:src/app/api/world/diary/route.ts:68-183,200-295`。
- `e2020c6:src/app/api/world/wish/route.ts:34-129`。
- `e2020c6:src/lib/file-user-store.ts:697-723,945-1105`。

### 5.7 V1 Context Architecture

```text
Chat
→ sees global prompts + echo-room prompt + same-mode recent 10 messages

Memory Extractor
→ sees global prompts + memory-extractor prompt + one submitted message

Typology / Stage Echo / Stage Profile
→ sees global prompts + module prompt + selected questionnaire answers

Final Profile
→ sees global prompts + module prompt + stage frameworks + typology + stage notes
  + selected answer samples + importance-ranked Memory

Life Letter
→ sees global prompts + module prompt + runtime persona + profile sections + recent Memory

Parallel World
→ sees global prompts + module prompt + runtime persona + profile + recent Memory
  + selected Letter/world/appState continuity data
```

**V1 不存在统一 Context Engine。** 统一部分只有 system prompt wrapper；真正的数据读取、排序、take 数量、字符截断和 JSON 字段由各 API 独立实现。

## 6. V1 Data Architecture

```text
.echoverse-data/
├─ users.json                         # 用户索引
└─ users/{userId}/
   ├─ profile.json                    # 账户资料、出生日期、性别、世界角色参考
   ├─ memory.json
   │  ├─ memories[]                   # 长期 Memory（实际 UI 通常为空）
   │  ├─ profileDocuments[]           # 可见 Profile + soul + agents
   │  ├─ memoryDocument               # readiness、snapshot、当前模块
   │  ├─ appState{}                   # Persona + parallel_world.*
   │  └─ conversations[]              # Chat，最多 200
   ├─ actions.jsonl                   # 事件日志，append-only
   ├─ letters.json                    # 最近 10 封回信
   └─ world.json                      # worldStates + parallel_world.* appState
```

| 数据对象 | 写入规则 | 读取规则 |
|---|---|---|
| `profileDocuments` | 按 `section` upsert，保留原 createdAt | 全量返回，再由调用方选择 |
| `appState` | 按 key 覆盖 | 指定 keys 精确读取 |
| `memories` | append-only | 全量/importance+recent 排序后 slice |
| `conversations` | append，整个数组保留最后 200 | 按 mode 过滤、recent N |
| `letters` | 新记录前插，保留 10 | recent N |
| `worldStates` | append，保留 200 | recent N |
| `actions.jsonl` | append-only | recent 25 |

Prisma/SQLite 在 V1 仓库中是遗留 artifact，不是主运行时：`package.json` 仍含 Prisma 依赖，`prisma/schema.prisma` 与 seed 仍在，但 `src` 下没有 `PrismaClient`、`@prisma/client` 或 `@/lib/db` 引用，且没有 db/migrate/seed script。`ff8134c` 已删除 `src/lib/db.ts` 并引入文件存储。

Evidence：`e2020c6:src/lib/file-user-store.ts:15-154,344-363,601-653,697-887,906-1105`；`e2020c6:package.json:5-38`；历史 diff `b5100d4..ff8134c`。

## 7. V1 Limitations

1. **产品叙述与可达链路不一致。** README 宣称 Echo Room 对话和 Memory Extraction，但前端没有调用两个 API。
2. **Memory 是孤立能力。** API 存在但没有触发者；Chat 也不触发提取。其 schema 没有生命周期、去重、冲突、关系、有效时间或修正。
3. **Chat 不是 Persona Chat。** API 只用 recent 10 messages；已经保存的 Persona/Profile/Memory 不会进入模型。
4. **Retrieval 只是排序与截断。** 没有 embedding、语义相关性、query-aware selection、摘要、token budget、时间过滤或 rerank。
5. **Persona 更新不是持续学习。** 固定问答/档案重新生成和 section upsert 可以覆盖结果，但没有新 Memory 驱动的增量更新、版本、证据回溯或冲突处理。
6. **Context 规则分散。** 每个 route 自己决定 take 数量和字符截断，无法证明跨模块具有一致的记忆/时间语义。
7. **现实 Timeline 输入不存在。** `life_event` 只是 Memory type；`long_term_timeline` 是平行世界模型输出。
8. **Evaluation 不存在。** 无测试集、评分器、离线/在线 eval 或回归门禁。
9. **部分 Prompt/asset 没有执行路径。** `world-character-reference.md`、`world-scene-image.md` 等 Prompt 没有被 `loadPrompt` 调用，不能算已实现的模型能力。

## 8. Current V2 Product Architecture

当前 V2 是“V1 基线 + 工作树品牌迁移 + 未提交 Life Branch”。

| 能力 | 页面入口 | API / 核心文件 | 输入 | 输出/存储 | UI 可触发 |
|---|---|---|---|---|---|
| 回声人格 | `/echo-room` | `/api/user-memory`、`/api/persona/typology`、`/api/persona/stage-echo`；`persona-question-bank.ts` | 200 个题库答案 | Persona appState、Stage notes/frameworks、typology | 是 |
| 回声档案 | `/profile` | `/api/profile`、`/api/profile/generate`、`/api/export/profile` | Persona artifacts + Memory；用户可手工编辑 section | profileDocuments、runtime documents、导出 | 是 |
| 人生回信 | `/letters` | `/api/letters`、`/api/letters/suggestions` | 用户问题/category + Persona/Profile/Memory | letters.json | 是 |
| 平行小世界 | `/world` | `/api/world/script`、`/api/world/diary`、`/api/world/wish` | Persona/Profile/Memory/Letters/世界历史/寄语 | world.json + parallel_world appState | 是 |
| 人生分叉 | `/life-branch`、`/life-branch/[id]` | `/api/life-branch/**`；`life-branch.ts` | 分叉日期、选择、动态问答、确认后的过去人格；校准阶段读取当前 Profile/Memory | life-branches.json 中的 Branch/PastPersona/BasePersona/初始世界 | 是 |
| Conversation / Chat | 无页面入口 | `/api/chat` | message + mode | memory.json.conversations | **否（仅 API）** |
| Memory Extraction | 无页面入口 | `/api/memories/extract` | message + optional sourceMessageId | memory.json.memories | **否（仅 API）** |
| 用户系统 | 全站 user center | `/api/user-center`、`/api/user-memory` | 注册、登录、资料 | users.json + 每用户文件 | 是 |
| Evaluation | 无 | 无 | — | — | **不存在** |

相对 V1，EchoMe 品牌迁移修改了页面 title/metadata、Logo/导航/文案、Prompt 内产品名和 README，但未改变主要 AI input/output schema。`git diff e2020c6` 显示 `src/lib/ai.ts`、Chat、Memory Extraction、Persona API、Profile generation、Runtime Persona、World AI 主逻辑均无机制性 diff；`letters/route.ts` 只是签名品牌文案变化。

## 9. V2 AI Architecture

### 9.1 共享层

```text
Environment config
→ OpenAI-compatible client
→ global-system + global-soul + global-agents
→ module prompt
→ route 自己构造的 user JSON/messages
→ Chat Completion
```

Evidence：`src/lib/ai.ts:9-65,74-115,135-217`。

### 9.2 当前每个模块真正注入给 LLM 的 Context

| 模块 | 模型实际看到 | 没有看到 |
|---|---|---|
| Chat | global prompts + `echo-room.md` + 同 mode 最近 10 conversation messages | Memory、Persona、Profile、问答、Timeline、World/current state |
| Memory Extractor | global prompts + `memory-extractor.md` + 当前 message | 既有 Memory、Persona、Conversation history、来源上下文 |
| Typology | global prompts + `persona-typology-analyzer.md` + targets + allowed types + 对应加权答案 | Memory、Profile、历史世界 |
| Stage Echo/Profile | global prompts + stage module prompt + 当前阶段答案/weights + required sections | 其他阶段原始答案（Stage route）、外部 Memory |
| Final Profile | global prompts + profile module prompt + Stage Frameworks + Typology + Stage Echo + 筛选答案样本 + importance top 80 Memory | Chat、Letters、World、时间相关检索 |
| Letter Suggestions | runtime Persona + Profile sections + recent 30 Memory + recent 8 Letter questions + random seed | Chat、World state |
| Life Letter | question/category + runtime Persona + Profile sections + recent 30 Memory | Chat、World/Branch |
| Parallel Life Script | 注册年龄/出生日期/性别 + runtime Persona + Profile + importance top 80 Memory | Chat、Life Branch |
| World Diary | runtime Persona + Profile + recent 30 Memory + 10 Letters + 5 Worlds + latest/script/life records/wish + user demographics/world character | Chat、Life Branch |
| World Wish | 用户 message + runtime Persona + Profile + recent 30 Memory + latest world/script | Chat、Life Branch |
| Life Branch | 见第 11 节；分阶段最小化读取，但 Calibration 读取当前全部 Profile 和 top 60 Memory | Chat、Letters、World；没有按日期过滤现实 Profile/Memory |

主证据：`src/app/api/chat/route.ts:29-47`；`src/app/api/memories/extract/route.ts:29-75`；`src/app/api/profile/generate/route.ts:98-156,249-364`；`src/app/api/letters/route.ts:159-204`；`src/app/api/letters/suggestions/route.ts:27-72`；`src/app/api/world/diary/route.ts:77-183`；`src/app/api/world/wish/route.ts:54-103`；`src/lib/parallel-life-script.ts:50-100`。

## 10. V2 Memory / Persona / Context

### 10.1 Memory 当前状态

| 能力 | 结论 | 实现层 | Evidence |
|---|---|---|---|
| Extraction | API 存在；主 UI 不触发 | Prompt + Program | `src/app/api/memories/extract/route.ts:20-89`；全项目 caller 搜索为空 |
| 判断是否值得保存 | 由 Prompt 返回空/非空 | Prompt | `prompts/memory-extractor.md:3-29` |
| 分类 | 模型提出 type；程序只接受 8 类 | Hybrid | `src/lib/constants.ts:41-53`；extract route `48-70` |
| emotion | 模型生成，程序清洗 string | Hybrid | extract route `10-17,60-63` |
| importance | 模型生成，程序 round/clamp 1..10，默认 5 | Hybrid | extract route `64-67` |
| confidence | 模型生成，程序 clamp 0..1，默认 0.6 | Hybrid | extract route `68` |
| sourceMessageId | 可由 API caller 提供；不自动关联 Chat | Program 字段 | `src/lib/file-user-store.ts:61-70`；extract route `29-35,69` |
| 写入 | 生成 UUID、统一 createdAt、数组末尾追加 | Program + Data Structure | `src/lib/file-user-store.ts:825-858` |
| Retrieval | recent 或 importance-first，再按 createdAt，slice N | Program | `src/lib/file-user-store.ts:805-823` |
| Persona evidence | Final Profile 可读 top 80；Runtime Persona 只写入前 12 条 | Program | profile route `98-156,524-535`；`persona-runtime.ts:157-172` |
| Update / Merge / Delete / Expire / Conflict / Relation / Correction | **不存在** | — | store 只有 list/create，无对应方法；全项目语义搜索无匹配 |
| Fact/Event/Preference/State 统一模型 | **不存在** | — | 只有 8 个扁平 type；无 entity/relation/state/time schema |
| long-term / short-term 分层 | **不存在** | — | 无 tier/status/expiry 字段 |

### 10.2 Persona 当前状态

Persona pipeline 与 V1 相同：

```text
200 fixed questions
→ persisted answer state
→ weighted Typology
→ 4 Stage Echoes + 4 Stage Frameworks
→ final 7 visible profile sections
→ program-built Soul/Agents runtime documents
→ Letter / World / Life Branch calibration
```

阶段边界为 45、95、165、200；每阶段题数 45、50、70、35。UI 允许回退一题和重置，答案/Typology/Stage state 同时存在浏览器本地和服务端 appState。Profile section 可以通过 `/api/profile` PATCH 覆盖。没有自动监听新 Memory 并增量更新 Persona 的后台机制。

Evidence：`src/lib/persona-question-bank.ts:1-35,89-135`；`src/components/echo-room-client.tsx:683-930,1140-1272`；`src/app/api/persona/stage-echo/route.ts:55-148,160-230`；`src/app/api/persona/typology/route.ts:38-110,147-174`；`src/app/api/profile/generate/route.ts:89-220`；`src/lib/persona-runtime.ts:24-84`。

### 10.3 Retrieval 与 Context

“Retrieval”在当前代码中的真实含义是固定排序/取最近 N，而非语义召回：

| Consumer | Memory 选择 | 其他历史选择 |
|---|---|---|
| Chat | 不读取 | same-mode conversations recent 10 |
| Profile | importance-first, max 80；模块内通常再 slice 36/80 | Stage appState 精确 keys |
| Letter | recent 30 | suggestion recent letters 8 |
| Parallel Script | importance-first, max 80 | stored script 精确 key |
| World Diary/Wish | recent 30 | letters 10、worlds 5、多个 appState keys |
| Life Branch Calibration | importance-first, max 60 | 全部 profileDocuments |

不存在：embedding/vector index、query-aware relevance、reranking、摘要、token counting、统一 prompt budget、日期过滤、Memory graph。字符长度控制由部分调用方用 `truncateText` 分散实现。

## 11. Life Branch Deep Dive

### 11.1 状态机与完整链路

```text
Branch Creation (draft)
→ Dynamic Questions (questions_generated)
→ Past Persona (past_persona_generated)
→ Calibration (仍为 past_persona_generated)
→ User Confirmation (persona_confirmed)
→ World Creation (world_created)
→ Detail page 展示初始世界与 2~3 个事件
→ 后续 Simulation API：不存在
```

| 阶段 | API / 函数 | 读取的现实数据 | Prompt | 输出与保存 |
|---|---|---|---|---|
| Creation | `POST /api/life-branch` → `validateLifeBranchCreation` | `profile.birthDate` 仅用于计算分叉年龄 | 无 | branchDate、decision、options、real/parallel choice → `life-branches.json` |
| Questions | `/questions` → `generateLifeBranchQuestions` | birthDate、gender；只传 `personaExists` boolean，不传 Persona 内容 | `life-branch-question-generator.md` | 6~10 题（请求 8） |
| Past Persona | `/past-persona` → `distillPastPersona` | 只使用 branch facts + 用户对动态问题的回答 | `past-persona-distillation.md` | PastPersona：事实、traits、needs、关系、环境、恐惧/欲望、unknown |
| Calibration | `/calibrate` → `calibrateBranchBasePersona` | 当前注册资料、**全部 Profile Documents**、importance top 60 Memory；不读 Chat/Letters/World | `branch-persona-calibration.md` | BranchBasePersona + futureInformationBlacklist |
| User Confirmation | `/confirm-persona` | 用户编辑 summary/coreStates/unknownAreas | 无 LLM | UserValidatedPastPersona |
| World Creation | `/create-world` → `generateInitialLifeBranchWorld` | Branch facts + BranchBasePersona + UserValidatedPastPersona | `life-branch-initial-world.md` | InitialWorldState、openingNarrative、2~3 events |
| Simulation | 无 | 无 | 无 | **不存在；当前只生成第一幕** |

前端调用顺序证据：`src/components/life-branch-client.tsx:147-345`；详情页只读：`src/components/life-branch-detail-client.tsx:31-100`。

### 11.2 数据结构

`LifeBranch` 保存完整流程状态：branchDate/age、decision/options、questions+answers、PastPersona、BranchBasePersona、用户确认版 Persona、InitialWorldState、opening narrative、events、status 和时间戳。状态枚举为 `draft / questions_generated / past_persona_generated / persona_confirmed / world_created`。

Evidence：`src/lib/life-branch-types.ts:1-127`。

### 11.3 时间隔离

- `branchDate` 来自用户创建表单，程序校验格式；若账户有 birthDate，程序计算 `ageAtBranch`。Evidence：`src/lib/life-branch.ts:56-151`；`src/app/api/life-branch/route.ts:45-53`。
- Question generation 不读取当前 Persona 内容，只接收 `current_persona_exists` boolean，这是良好的阶段隔离。Evidence：`src/app/api/life-branch/questions/route.ts:40-50`；`src/lib/life-branch.ts:158-188`。
- Past Persona 只用分叉事实和用户回答，不读当前 Profile/Memory。Evidence：`src/lib/life-branch.ts:191-221`。
- Calibration 读取当前全部 Profile Documents 与 importance top 60 Memory，字段带 `createdAt/updatedAt`，但程序没有以 `branchDate` 过滤。Evidence：`src/app/api/life-branch/calibrate/route.ts:41-65`；`src/lib/life-branch.ts:224-269`。
- Prompt 要求“事实隔离，特征继承”，并让模型产出 `futureInformationBlacklist`；程序只把返回值归一化为 string array，没有独立事实识别器、日期比较、provenance 验证或 blacklist enforcement engine。Evidence：`prompts/branch-persona-calibration.md:3-25,30-53`；`src/lib/life-branch.ts:461-481`。
- Initial World 再把 blacklist 放在 `branch_base_persona` 内交给模型，Prompt 要求遵守；程序不会逐字段阻止黑名单事实进入文本。Evidence：`src/lib/life-branch.ts:272-300`；`prompts/life-branch-initial-world.md:3-23`。

**时间 Context 隔离：Weak。** 有分阶段输入、日期/年龄数据结构和 Prompt 约束，所以不是完全没有设计；但核心“分叉后现实事实不得进入模拟”的执行依赖模型自己识别、生成 blacklist、再自行遵守，缺少程序级 date filter 与输出检查。

### 11.4 现实 / 模拟数据隔离

- 每用户独立 `life-branches.json`；CRUD 只操作该文件。Evidence：`src/lib/file-user-store.ts:348-370,952-1064`。
- Life Branch 各 route 只调用 `updateFileLifeBranch` 保存结果；不会调用 `createFileMemories`、`upsertFileProfileDocument`、`createFileConversationMessage` 或 world state writer。
- 它会向 `actions.jsonl` 写过程事件，但 payload 只含 branch ID、计数、状态类元数据，不成为主 AI Memory。
- Reality 模块没有读取 `life-branches.json` 的代码；Life Branch 也不读取 World/Letter/Chat。

**现实/模拟存储隔离：Strong。** 数据文件、类型、ID namespace（`branch_*`）和 CRUD 均独立，没有写回 Reality Memory/Profile/Conversation/World 的路径。注意这不等于时间隔离强：Calibration 仍会只读现实 Profile/Memory 来校准特征。

### 11.5 Life Branch 当前边界

- 创建、提问、过去人格、校准、人工确认、初始世界生成均有真实代码与 UI 调用。
- 结构化输出有程序归一化、字段数量/长度检查与一次结构重试。
- 后续连续模拟、事件推进、分支内 conversation、分支 Memory、回滚/重算、删除、导出、评测均不存在。
- `calibrate` 保存后 status 仍为 `past_persona_generated`，直到用户确认才变为 `persona_confirmed`；状态枚举没有独立 `calibrated` 状态。

## 12. V1 → V2 Product Diff

| 能力 | V1 (`e2020c6`) | 当前 V2 工作树 | 变化性质 |
|---|---|---|---|
| 回声人格 | 200 题、4 stages、Stage Echo/Profile、Typology 已完整存在 | 机制相同；品牌文案改为 EchoMe | **Unchanged**（品牌调整） |
| 回声档案 | 分 section 生成、编辑、导出、runtime docs 已存在 | 机制相同；品牌文案改名 | **Unchanged** |
| 人生回信 | 建议问题、Persona/Profile/Memory context、持久化已存在 | 机制相同；署名变为 EchoMe | **Unchanged** |
| 平行世界 | life script、daily diary、wish/reply、历史连续性已存在 | 机制相同；品牌文案改名 | **Unchanged** |
| 人生分叉 | 不存在 | 完整到初始世界/事件；尚无持续 Simulation | **New** |
| Conversation / Chat | API 存在、UI 不调用 | 相同 | **Unchanged** |
| Memory | 提取 API、append、简单 retrieval；UI 不调用 | 相同 | **Unchanged** |
| 用户持久化 | `.echoverse-data` 每用户 5 个数据文件 | 新增第 6 个 `life-branches.json`；旧目录保留兼容 | **Expanded** |
| 品牌 | Echoverse OS / 平行宇宙的回声 | EchoMe | **Refactored（文案）** |
| Evaluation | 不存在 | 不存在 | **Unchanged / Absent** |

**产品层最重要的考古结论：** 背景叙述中把 Memory、Persona、Retrieval、Context、Evaluation 都列作赛后 V2 升级，但代码历史不支持这一整体归因。Persona/Profile/Letter/World 及基础 Memory/Context 机制已经在 `v1.0.0` 前存在；当前工作树可证明的新产品能力是 Life Branch，另有全站品牌迁移。

## 13. V1 → V2 AI Architecture Diff

### 13.1 核心机制变化

```text
V1
global prompt wrapper
+ fixed Persona pipeline
+ append-only Memory API（无 UI trigger）
+ route-local recent/importance retrieval
+ route-local Context assembly
+ Letter / Parallel World simulation

↓ 当前 V2

上述机制原样保留
+ Life Branch 分阶段 Prompt pipeline
+ Branch-specific PastPersona / BranchBasePersona / InitialWorld schema
+ 独立 life-branches.json
+ Prompt-dominant temporal isolation
+ EchoMe 品牌 Prompt
```

| AI Mechanism | V1 | V2 | 实质变化 |
|---|---|---|---|
| Model wrapper | OpenAI-compatible chat.completions + global/module prompt | 相同 | 无 |
| Persona | 200 题 → stages → profile → runtime docs | 相同，并作为 Branch calibration evidence | 下游扩展 |
| Memory | Prompt extraction + allowlist + append | 相同 | 无 |
| Conversation | recent 10、mode 隔离、不读 Persona/Memory | 相同 | 无 |
| Retrieval | recent/importance sort + fixed N | 相同；Branch 新增 importance top 60 | 新 consumer，无新算法 |
| Context | 各 route 手工组装 | 相同；新增 Life Branch route-local context | 扩展但未统一 |
| Simulation | 平行世界持续日记 | 另加 Life Branch 初始世界 | New scenario；Branch 未持续 |
| Temporal isolation | 不存在历史分叉机制 | 日期/年龄 schema + Prompt blacklist，无程序 date filter | New，但 Weak |
| Reality/simulation storage | world.json 与 memory/profile 分开 | Life Branch 再增加独立文件/namespace | Expanded / Strong |
| Evaluation | 不存在 | 不存在 | 无 |

### 13.2 数据结构变化

| 对象 | V1 → V2 |
|---|---|
| `profile` | 结构未变；EchoMe 文案变化 |
| `memory` | schema、写入和 retrieval 未变 |
| `appState` | 基础结构未变；Life Branch 不复用 appState |
| `conversations` | 未变 |
| `letters` | 数据结构未变；默认署名文案变更 |
| `world` | 结构与生成机制未变 |
| `lifeBranches` | **新增数据对象**：独立 `life-branches.json`、`LifeBranch` 聚合与状态机 |

Evidence：`git diff e2020c6 -- src/lib/file-user-store.ts` 只有默认品牌文案、Life Branch import/init/CRUD；核心 Memory/Conversation/Profile/World 方法无改动。Life Branch 其余 16 个文件均为 untracked。

## 14. Prompt vs Program Comparison

### 14.1 V1 / V2 主要实现方式

| 能力 | V1 主要实现方式 | V2 主要实现方式 |
|---|---|---|
| Persona 判断 | **Hybrid**：固定题/weights/阶段门槛/allowlist 为 Program；人格解释为 Prompt | **Hybrid**：相同；Life Branch calibration 追加 Prompt 推断与用户确认 |
| Memory 分类 | **Hybrid**：Prompt 选 type；Program allowlist | **Hybrid**：相同 |
| Memory 写入 | **Program + Data Structure**：UUID/时间/append | **Program + Data Structure**：相同 |
| Memory 更新 | **不存在** | **不存在** |
| Retrieval | **Program**：recent/importance sort + slice | **Program**：相同；新增 Branch top 60 consumer |
| Context Selection | **Program**：每 route 手工读取与截断 | **Program**：相同；Life Branch 也独立组装 |
| 时间隔离 | **不存在** | **Hybrid（Prompt 主导）**：Program 保存日期/年龄并分阶段；Prompt 识别/禁止未来事实 |
| 模拟隔离 | **Data Structure + Program**：world 独立文件/方法 | **Data Structure + Program**：新增 life-branches 独立文件/CRUD |

### 14.2 Prompt 声明与产品机制的差异

| 声明/能力 | Prompt says | Code actually does | 判断 |
|---|---|---|---|
| 全局人格知道用户的记忆、选择、经历和轨迹 | global prompt 描述完整数字人格 | 只有调用方显式注入的数据可见；Chat 不注入这些数据 | Prompt 不等于 Context |
| Echo Room 是人格化对话 | `echo-room.md` 定义回应身份 | UI 不调用 `/api/chat`；固定问答在浏览器展示下一题 | API 存在，产品链路不存在 |
| 长期 Memory | extractor Prompt 定义是否保存与分类 | API 无 caller；主 UI 不产生 Memory | 机制孤立 |
| Memory confidence/importance | Prompt 生成数值 | 程序只 clamp，不校准、评测或随时间更新 | Hybrid，但语义可靠性依赖模型 |
| Persona runtime rules | Agents/Soul 文档声明回应约束 | Letter/World 实际注入；Chat 不注入 | 部分模块真实执行 |
| 历史时间隔离 | Branch Prompt 要求事实隔离、特征继承 | 当前 Profile/Memory 未按日期过滤；blacklist 为模型输出 | Prompt 主导，Weak |
| Reality/Simulation isolation | Branch Prompt 声明隔离 | 独立文件和 CRUD，且无回写 Reality store | 明确程序机制，Strong |
| World character / scene image | Prompt 文件存在 | 没有 `loadPrompt` caller 或 image generation wrapper | 仅文件，不是产品机制 |
| Evaluation | 背景目标声明 | 无 eval/test/score/regression 文件或脚本 | 不存在 |

## 15. Code Evidence Index

### V1

#### Persona

- 结论：V1 已有完整 200 题与 4 阶段。  
  Evidence：`e2020c6:src/lib/persona-question-bank.ts:1-35,89-135`。
- 结论：Echo Room 是固定问答，不是 Chat API。  
  Evidence：`e2020c6:src/components/echo-room-client.tsx:1164-1235`；项目内无 `/api/chat` UI caller。
- 结论：Stage Echo 同时生成 Stage Profile Framework 并写 appState。  
  Evidence：`e2020c6:src/app/api/persona/stage-echo/route.ts:66-148,160-230`。
- 结论：Typology 有 Program 级问题完整性与类型 allowlist。  
  Evidence：`e2020c6:src/app/api/persona/typology/route.ts:38-110,122-174`。

#### Memory

- 结论：Memory schema 为单层 append-only item。  
  Evidence：`e2020c6:src/lib/file-user-store.ts:57-67,798-850`。
- 结论：分类由 Prompt 提出、程序 allowlist/clamp。  
  Evidence：`e2020c6:prompts/memory-extractor.md:3-29`；`e2020c6:src/app/api/memories/extract/route.ts:41-75`。
- 结论：标准 UI 不触发提取。  
  Evidence：V1 UI `fetchWithLocalUser` caller 列表无 `/api/memories/extract`；`/api/chat` route 也无 extract 调用。

#### Chat

- 结论：只读取同 mode 最近 10 条，不读 Persona/Memory。  
  Evidence：`e2020c6:src/app/api/chat/route.ts:29-47`。
- 结论：总保存上限 200，按 mode 过滤。  
  Evidence：`e2020c6:src/lib/file-user-store.ts:853-895`。

#### Profile

- 结论：V1 Final Profile 已综合 Stage Framework、Typology、Stage Echo、答案与 Memory。  
  Evidence：`e2020c6:src/app/api/profile/generate/route.ts:98-171,249-364,524-635`。
- 结论：Soul/Agents 是程序从 Profile/Memory 拼成的 runtime documents。  
  Evidence：`e2020c6:src/lib/persona-runtime.ts:24-84,87-172`。

#### World

- 结论：V1 已有平行人生剧本与持续日记。  
  Evidence：`e2020c6:src/app/api/world/script/route.ts:28-91`；`e2020c6:src/app/api/world/diary/route.ts:68-183,200-295`。
- 结论：世界日记读取 Persona/Profile/Memory/Letters/World history/appState。  
  Evidence：`e2020c6:src/app/api/world/diary/route.ts:77-176`。

#### Letter

- 结论：V1 回信读取 Runtime Persona、Profile sections 和 recent 30 Memory，并保存最近 10 封。  
  Evidence：`e2020c6:src/app/api/letters/route.ts:159-245`；`e2020c6:src/lib/file-user-store.ts:906-943`。

#### Storage

- 结论：V1 主运行时是 `.echoverse-data` 文件存储，Prisma 不参与 `src` runtime。  
  Evidence：`e2020c6:src/lib/file-user-store.ts:15-154,344-363`；`e2020c6:package.json:5-38`；`git grep e2020c6 -- src` 无 Prisma runtime import。

### V2

#### Persona

- 结论：当前 Persona 主机制与 V1 相同。  
  Evidence：`git diff e2020c6 -- src/lib/persona-question-bank.ts src/app/api/persona src/app/api/profile/generate/route.ts src/lib/persona-runtime.ts` 无机制 diff；当前证据见 `src/lib/persona-question-bank.ts:106-135`、`src/app/api/profile/generate/route.ts:98-220`。

#### Memory

- 结论：当前仍为 append-only、简单排序/截断。  
  Evidence：`src/lib/file-user-store.ts:805-858`。
- 结论：当前 Extractor 仍无 UI caller。  
  Evidence：`src/app/api/memories/extract/route.ts:20-89`；全项目 `/api/memories/extract` 搜索只命中 route 自身。

#### Retrieval / Context

- 结论：共享 AI 层只统一 system prompt，不统一用户 Context。  
  Evidence：`src/lib/ai.ts:41-65,162-217`；各 API 各自构造 user JSON。
- 结论：Chat 不读 Persona/Memory。  
  Evidence：`src/app/api/chat/route.ts:29-47`。
- 结论：Profile/Letter/World/Life Branch 使用不同固定 N 与截断规则。  
  Evidence：`src/app/api/profile/generate/route.ts:98-156,524-535`；`src/app/api/letters/route.ts:159-204`；`src/app/api/world/diary/route.ts:77-183`；`src/app/api/life-branch/calibrate/route.ts:41-65`。

#### Life Branch

- 结论：完整到“初始世界”，没有后续 Simulation。  
  Evidence：`src/lib/life-branch-types.ts:1-127`；全部 `/api/life-branch/**` route 只有 create/questions/past/calibrate/confirm/create-world；详情组件只读展示。
- 结论：Questions/Past Persona 阶段不接触当前 Persona 内容。  
  Evidence：`src/lib/life-branch.ts:158-221`。
- 结论：Calibration 接收未按日期过滤的当前 Profile/Memory。  
  Evidence：`src/app/api/life-branch/calibrate/route.ts:41-65`；`src/lib/life-branch.ts:224-269`。
- 结论：`futureInformationBlacklist` 是 Prompt/模型产物，Program 只归一化。  
  Evidence：`prompts/branch-persona-calibration.md:21-53`；`src/lib/life-branch.ts:461-481`。
- 结论：Branch 结果不写回 Reality Memory/Profile/Conversation/World。  
  Evidence：`src/lib/file-user-store.ts:952-1064`；Life Branch routes 只使用 Life Branch CRUD 和 action logger。

#### Git / Diff

- 结论：V2 没有提交，HEAD 与 main/origin/main 相同。  
  Evidence：`git rev-parse HEAD main origin/main` 全为 `9562e12`；`git rev-list --left-right --count` 为 `0 0`。
- 结论：相对 V1，既有 AI Prompt 的 tracked diff 几乎全是品牌替换。  
  Evidence：`git diff e2020c6 -- prompts/**`；如 global system、memory extractor、profile、letter、world 均为 Echoverse → EchoMe 文案。
- 结论：Life Branch 是当前 untracked 工作。  
  Evidence：`git status --short` 与 `git ls-files --others --exclude-standard`。

## 16. Uncertainties / Items Requiring Human Confirmation

1. **精确黑客松截止 commit 不可由 Git 唯一确认。** `e2020c6` 与 `9562e12` 产品代码相同，但无法证明比赛提交发生在二者哪一个时间点。
2. **团队与个人贡献边界不可由 author 字段可靠还原。** 历史 commit 多数显示同一 author，无法据此确定每个功能的实际设计/编码贡献者。
3. **“V2”没有仓库内正式版本标记。** 当前 V2 是本次审计约定的工作树口径，不是 tag、release 或 commit。
4. **Prompt 目标不等于历史设计意图。** 代码可以证明执行链路，不能证明某个未连通 API 是刻意保留、黑客松临时断链还是赛后未完事项。
5. **未运行模型，不能评价实际生成质量。** 本报告能确认输入、Prompt、输出校验和持久化，不能确认特定 OpenAI-compatible provider/model 的遵循率、稳定性或成本。
6. **未读取私人数据。** 因此不能确认现实数据中 Memory 是否为空、是否存在人工/API 外部写入，或历史用户数据分布。
7. **没有可用 Evaluation 结果。** 无法从代码推导人格相似度、记忆准确率、时间泄漏率、用户留存或生成质量。

# Information Needed From Product Owner

1. 黑客松官方提交截止时间、实际提交的 commit SHA，以及最终 Demo 视频/PPT/截图或构建包。
2. V1 各模块的团队成员分工与 Owner 赛后独立开发的起始日期/功能边界。
3. 当前“V2 完成”的业务定义：哪些未提交功能被视为正式完成，Life Branch 是否计划只到第一幕还是必须持续模拟。
4. 真实用户/测试数据与可公开指标：用户数、问答完成率、档案生成成功率、回信/世界/分叉使用量、定性反馈。
5. Memory 与时间隔离的预期产品语义：哪些内容应长期保留、允许用户如何纠正/删除、分叉后事实泄漏的可接受标准。
6. Persona/Memory/Life Branch 的目标 Evaluation 指标、人工评分规范、已有回归样例与已知失败案例。
7. `/api/chat` 与 `/api/memories/extract` 未接入 UI 的产品决策背景：刻意隐藏、暂缓上线，还是尚未完成。
8. 本地敏感数据的隐私、备份、删除和迁移政策，以及未来是否需要从 `.echoverse-data` 迁往加密/云端存储。
