# EchoMe｜回响

> 蒸馏人格、保存记忆，并在另一个世界里听见自己的回声。

![EchoMe 首页](assets/screenshots/home.png)

**EchoMe** 是一个面向个人的 AI 人格蒸馏与平行世界产品原型。它通过阶段式问答、长期记忆、人格档案、人生回信和平行世界模拟，把用户零散的表达组织成一个可以持续生长的数字人格上下文。

EchoMe 不是只回答单轮问题的通用聊天助手。它希望探索的是：当 AI 与一个人长期相处时，如何逐步理解这个人的人格底色、价值倾向、表达习惯、记忆线索和现实处境，并让这些信息在后续交互中保持连续。

本仓库是面向 AI 产品经理岗位的个人作品集项目，展示产品链路、信息架构、AI 上下文编排、Prompt 分层、数据持久化与交互原型。当前尚未开展正式用户验证，也没有在线体验地址。

## 产品定位

大多数 AI 对话从一个空白窗口开始。即使模型能给出流畅回答，它也很难持续理解“你是谁”“你经历过什么”，以及为什么同一个建议对不同的人意义不同。

EchoMe 将人格理解拆成一条渐进链路：

1. 通过分阶段问答收集用户的选择、经历与自我描述；
2. 将回答、人格类型与记忆整理为结构化回声档案；
3. 基于档案生成更贴近用户语境的人生回信；
4. 将人格与记忆映射为一条具有连续性的平行人生；
5. 让现实中的用户与“另一个自己”通过书信、寄语和世界日记保持连接。

产品追求的不是复制一个人的全部，也不是给人格贴上绝对标签，而是建立一套能够被查看、修正、导出和继续使用的人格上下文。

## 项目真实边界

- **项目性质**：个人独立完成的 AI 产品作品集，用于展示产品设计与工程落地能力。
- **当前状态**：核心人格、档案、回信、平行世界和人生支线原型已经形成，可在本地运行。
- **验证情况**：已完成 lint 与 production build；尚未开展正式用户研究、规模化测试或效果评测。
- **在线体验**：目前没有公开部署地址，完整体验需要在本地配置兼容 OpenAI 的模型服务。
- **不声称的结果**：没有规模化用户、商业收入、医疗效果或心理干预效果数据，也不把模型输出描述为客观人格诊断。

## 五阶段产品链路

| 阶段 | 回答的问题 | 主要输出 |
|---|---|---|
| 01 回声人格 | 我是谁，我如何选择，又如何理解自己？ | 阶段问答、人格类型、阶段回声与人格框架 |
| 02 回声档案 | 这些表达共同构成了怎样的人格与行为模式？ | 结构化人格章节、Soul 文档、Agents 文档 |
| 03 人生回信 | “另一个自己”会如何回应我的当下？ | 结合人格、记忆与问题生成的回信及行动建议 |
| 04 人生支线 | 如果从过去某个节点重新出发会怎样？ | 过去人格、校准结果与支线初始世界 |
| 05 平行小世界 | 另一个世界里的我正在怎样生活？ | 平行人生剧本、每日状态、世界日记与连续事件 |

### 回声人格

![回声人格](assets/screenshots/persona.png)

系统通过分阶段问题而不是一次性长表单收集人格信息。回答会与阶段回声、人格类型和后续记忆共同构成人格上下文，避免仅凭少量标签生成一个看似完整、实则空泛的“数字分身”。

### 回声档案

![回声档案](assets/screenshots/profile.png)

系统将回答、阶段框架、人格类型和重要记忆整理为结构化档案，同时生成供后续模块使用的 `Soul` 与 `Agents` 运行时文档。档案支持导出，便于用户查看、保存和迁移自己的内容。

### 人生回信

![人生回信](assets/screenshots/letters.png)

用户可以把现实中的困惑、选择或情绪写给另一个自己。系统会组合人格档案、近期记忆与历史内容，生成更贴近个人语境的回应。回信是自我探索材料，不是心理诊断或医疗建议。

### 人生支线

![人生支线](assets/screenshots/life-branch.png)

用户可以选择过去的人生节点。系统先还原当时的信息边界和人格状态，再创建一条不使用未来信息的支线世界。当前版本覆盖问题生成、过去人格蒸馏、人格校准与初始世界创建；长期模拟与分支管理仍需继续完善。

### 平行小世界

![平行小世界](assets/screenshots/world.png)

档案完成后，系统会建立一条平行人生剧本，并在后续世界日记中保持城市、居所、职业、关系、未完成事件和时间进度的连续性。用户还可以向平行世界寄出一句话，并在后续日记中收到回应。

## 核心产品原则

### 渐进式人格蒸馏

人格不是一次 Prompt 可以准确生成的结果。EchoMe 将问答、阶段总结、类型分析、记忆与档案生成分开处理，让人格上下文逐步形成。

### 共享人格基础，模块独立表达

回信、档案与平行世界共享 Soul、Agents、档案章节和记忆，但每个模块使用独立 Prompt 和输出结构。它们共享事实基础，同时避免所有功能都变成相同语气的聊天回答。

### 连续性优先于随机性

平行世界允许出现新的生活细节，但不能随意推翻已经建立的职业、关系、居住状态与未完成事件。随机性用于丰富生活，而不是破坏人物与世界的一致性。

### 用户数据与模型输出分离

用户输入、档案、记忆和世界状态保存在本地数据目录；模型负责生成和解释，不是用户事实的唯一来源。用户始终保留修正和判断权。

### 不把 AI 包装成心理诊断

EchoMe 面向自我记录、人格探索与叙事体验，不提供医疗诊断、心理治疗、危机干预或高风险决策建议。

## 系统架构

```mermaid
flowchart LR
    A["用户问答与个人资料"] --> B["Next.js App Router"]
    B --> C["人格与记忆编排层"]
    C --> D["全局与模块 Prompt"]
    D --> E["OpenAI-compatible GPT API"]
    E --> F["结构化模型输出"]
    F --> G["档案 / 回信 / 支线 / 世界"]
    C <--> H["本地用户文件存储"]
    H --> I[".echoverse-data/users/{userId}"]
```

当前运行时数据主要由 `src/lib/file-user-store.ts` 写入本地 `.echoverse-data/`。仓库同时保留 Prisma / SQLite schema，用于描述领域数据结构和后续持久化演进，但当前主运行链路不依赖 Prisma 数据库。

## 技术栈

| 层级 | 技术 |
|---|---|
| Web 框架 | Next.js 16 App Router |
| 前端 | React 19、TypeScript、Tailwind CSS 4 |
| 交互与动效 | Motion / Framer Motion、Lottie、Spline |
| AI 接入 | OpenAI SDK，支持 OpenAI-compatible API |
| 数据存储 | 本地 JSON / JSONL；保留 Prisma + SQLite schema |
| 导出 | JSZip |
| 工程检查 | ESLint、TypeScript、Next.js production build |

## 本地运行

环境要求：Node.js 20+、npm，以及一个支持 Chat Completions 的 OpenAI-compatible GPT API。

Windows PowerShell：

```powershell
git clone https://github.com/mumu0619/EchoMe.git
cd EchoMe
npm install
Copy-Item .env.example .env.local
```

macOS / Linux：

```bash
git clone https://github.com/mumu0619/EchoMe.git
cd EchoMe
npm install
cp .env.example .env.local
```

编辑 `.env.local`：

```dotenv
GPT_API_KEY="your_gpt_api_key"
GPT_BASE_URL="https://your-provider.example/v1"
GPT_MODEL="gpt-4.1-mini"
GPT_PROVIDER="openai-compatible"
```

启动：

```powershell
npm run dev
```

打开 [http://localhost:3000](http://localhost:3000)。

### 环境变量

| 变量 | 是否必需 | 说明 |
|---|---:|---|
| `GPT_API_KEY` | 是 | OpenAI 或兼容服务的 API Key |
| `GPT_BASE_URL` | 兼容服务需要 | 兼容服务的 `/v1` 地址；官方 OpenAI 可留空 |
| `GPT_MODEL` | 否 | 模型名称，默认回退为 `gpt-4.1-mini` |
| `GPT_PROVIDER` | 否 | 服务标识，默认根据 Base URL 判断 |
| `GPT_TIMEOUT_MS` | 否 | 请求超时时间，默认 45000 ms |
| `GPT_MAX_RETRIES` | 否 | 最大重试次数，默认 1 |
| `GPT_RESPONSE_FORMAT` | 否 | 默认 `json_object`；不兼容时可设为 `none` |
| `OPENAI_*` | 否 | 为旧配置保留的兼容变量 |

密钥只应放在 `.env.local` 或部署平台 Secret 中。未配置 API Key 时，页面和本地账户功能仍可加载，但依赖模型的人格生成、档案、回信与世界日记无法完成。当前仓库没有预生成的完整 Demo fallback。

## 数据与隐私

- 账户、资料、回答、记忆、档案、回信、世界状态和行为日志保存在 `.echoverse-data/`。
- `.echoverse-data/`、`.env.local`、SQLite 开发数据库、构建缓存和依赖目录均已被 Git 忽略。
- 当前文件存储适合本地原型和单实例验证，不适合直接用于无状态 Serverless 或多实例生产部署。
- 若部署到云端，应先迁移到受控数据库与对象存储，并补充加密、备份、删除、审计、访问控制和隐私政策。
- 人格问答可能包含敏感个人内容。部署者有责任取得用户授权，并提供数据导出与删除能力。

## 当前能力边界

- 模型对人格的归纳是生成式解释，不是客观、完整或永久有效的人格结论。
- 当前没有公开匿名 Demo 数据；访问者需要自行配置模型服务才能体验完整链路。
- 本地文件账户系统用于原型验证，不等同于生产级身份认证系统。
- 当前没有云端同步、多人协作、多设备迁移、生产级可观测性或灾备保证。
- 平行世界与人生支线是叙事模拟，不是对现实未来的预测。
- 人生回信不能替代心理咨询、医疗服务、法律意见或财务建议。

## 项目结构

```text
EchoMe/
├─ assets/screenshots/      # README 产品截图
├─ prompts/                 # 全局与模块 Prompt
├─ prisma/                  # Prisma / SQLite 领域 schema
├─ public/                  # 视觉、音频与静态资源
├─ src/app/                 # 页面与 App Router API
├─ src/components/          # 产品页面、交互和视觉组件
├─ src/lib/                 # AI、人格、记忆、用户与世界逻辑
├─ .env.example             # 环境变量模板
└─ package.json             # 依赖与工程脚本
```

## 工程验证

```powershell
npm run lint
npm run build
```

当前版本：ESLint 0 errors（有少量 Next.js `<img>` 优化警告），production build 通过。

## 后续计划

1. 将本地文件存储迁移为可部署的数据库与对象存储层。
2. 建立人格一致性、引用覆盖、长期连续性与越界回答评测集。
3. 增加人格事实的用户确认、修正、删除与版本记录。
4. 为人生支线补充长期模拟、分支管理和信息隔离验证。
5. 增加脱敏 Demo 与无需真实个人数据的体验路径。
6. 开展小样本用户任务验证并记录反馈与迭代依据。

## 仓库说明

部分内部包名、历史路径和数据目录仍保留 `echoverse-os` / `.echoverse-data`，这是项目演进过程中的兼容命名，不影响运行。

仓库源自 `srwolfhariz-prog/echoverse-os`，当前版本由 `mumu0619` 维护并继续开发。

## License

本项目采用 [MIT License](LICENSE)。
