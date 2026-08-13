# EchoMe

**EchoMe — 让另一个你，逐渐成形。**

EchoMe 是一个面向个人的 AI 数字自我产品。通过持续的人格问答、记忆沉淀与 AI 分析，逐渐理解用户的人格、价值观、表达方式与人生经历，并基于这些信息提供人格档案、人生回信、平行世界与人生分叉等体验。

当前 V1.0 版本已经形成完整产品闭环：

- **回声人格**：通过分阶段问答，逐步搭建人格框架、行为模式、深层映射与完整回声人格。
- **回声档案**：将用户的人格分析整理成可查看、可导出的个人 AI 人格文档。
- **人生回信**：基于用户的人格档案，以“另一种自己”的视角回应现实中的困惑、选择与情绪。
- **平行小世界**：在用户完成档案后，系统会生成一个平行宇宙中的生活剧本，并持续推演 TA 的日常、心情、状态和人生轨迹。
- **人生分叉**：回到一个曾经认真犹豫过的选择，先还原当时人格，再生成未选择道路的第一幕与关键节点。
- **用户系统与持久化**：支持注册、登录、头像、性别、出生日期、人生格言、用户隔离数据与本地文件型数据库，便于后续部署到云服务器长期运行。

EchoMe 既有实用价值，也有情绪价值。它可以作为一个私人定制化 AI 问答系统，也可以作为一个可下载、可迁移、可长期保存的人格档案雏形。未来，它可以接入机器人、个人 Agent、工作助理或更多陪伴型 AI 场景，让 AI 不只是“回答问题”，而是真正理解一个人。

## 本地开发

### 环境要求

- Node.js `20.9.0` 或更高版本
- npm

### 安装与启动

```powershell
git clone https://github.com/mumu0619/EchoMe.git
cd EchoMe
npm ci
Copy-Item .env.example .env.local
npm run dev
```

浏览器打开：

```text
http://localhost:3000
```

### AI 环境变量

项目支持 OpenAI-compatible API。请在本机 `.env.local` 中按实际服务填写以下变量；不要提交 `.env.local`，仓库只保留不含真实凭据的 `.env.example`。

```text
GPT_API_KEY
GPT_BASE_URL
GPT_MODEL
GPT_PROVIDER
GPT_TIMEOUT_MS
GPT_MAX_RETRIES
GPT_RESPONSE_FORMAT
```

也可以使用兼容的备用变量：

```text
OPENAI_API_KEY
OPENAI_BASE_URL
OPENAI_MODEL
```

未配置 API Key 时，静态页面和本地用户数据功能仍可运行，但调用模型的功能会返回配置提示。

### 本地数据

注册账号、人格档案、回信、平行世界和人生分叉等运行数据保存在项目根目录的 `.echoverse-data/`。该目录只属于当前电脑，已被 Git 忽略，不会进入公开仓库。换电脑后需要重新创建本地数据，或由用户自行安全迁移该目录。

### 构建检查

```powershell
npm run lint
npm run build
```
