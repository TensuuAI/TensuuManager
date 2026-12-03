# TensuuManager · 天枢群管家

> 天网恢恢，枢而不漏。

**天枢群管家（Tensuu）** 是一款自托管的群组管理与自动化工具：通过 [OneBot](https://onebot.dev/) 协议接入机器人账号，把关键词监控、成员治理、入群审核、自动应答、消息转发这些重复的群管理事务，变成一套可维护、可复用的规则；也可以接入你自己的 AI 模型，获得智能问答、群消息总结、图片与语音识别等能力。全部管理操作在一个本地 Web 控制台完成。

当前处于**开发预览版**阶段：功能仍在持续开发与调整中，可能存在不稳定或变化。

## 接入架构

下图展示经协议网关接入与平台原生直连两条路径，以及它们如何汇入统一接入层与社群治理核心。当前版本支持 OneBot v11 / v12；图中的 Satori、平台原生接入及论坛、直播等领域为后续扩展方向。

![天枢群管家接入架构：协议网关与平台原生直连汇入统一接入层和社群治理核心](assets/access-architecture.png)

## 产品能力

- 🛡️ **内容监控** — 关键词、消息频率、群文件等规则，配合警告、禁言等处置
- 👥 **成员管理** — 入群审核、智能名片、警告与信用分、不活跃清退
- ⚙️ **日常运营** — 问答词库、定时任务、消息转发、群通知
- 🧩 **多群方案** — 监控方案跨群共享或复制调整，官方云方案自动保持更新
- ✨ **AI 辅助**（可选）— 接入你自己的模型服务（兼容 OpenAI、Anthropic 等协议），实现 AI 问答、群消息总结、图片文字提取与语音转写，内置每日额度与用量统计；模型服务产生的外部费用由你自己的账号承担
- 📊 **运行管理** — 机器人与连接管理、消息记录、数据备份、应用内公告与检查更新

## 界面预览

**控制台概览** — 应用内公告、机器人统计与渠道分布

![控制台概览](assets/screenshots/console-overview.png)

**群列表** — 多个群统一登记，按分类、标签与所属连接管理

![群列表](assets/screenshots/group-list.png)

**监控方案** — 关键词规则、处理方式与启停状态

![监控方案](assets/screenshots/monitor-scheme.png)

**群聊监控记录** — 监控统计与最近触发记录

![群聊监控记录](assets/screenshots/monitor-logs.png)

**问答词库** — 问答知识的分类、命中与发送统计

![问答词库](assets/screenshots/faq-knowledge.png)

**AI 服务设置** — 接入模型、按任务分配并设置每日 Token 额度

![AI 服务设置](assets/screenshots/ai-service.png)

## 工作方式

- **自托管**：程序运行在你自己的电脑或服务器上，群数据保存在本地，无需注册在线服务账号。
- **单程序部署**：发布包内是单个 `datahub.exe`，控制台网页与默认配置已内嵌，内置 SQLite 存储，无需另装数据库。
- **机器人接入**：机器人账号与 OneBot 实现端（如 NapCat）由你自行准备并登录；天枢群管家通过 OneBot v11 / v12 与它通信，支持正向 / 反向 WebSocket 与 HTTP Webhook。没有现成的登录方案时，可在[获取与安装](#获取与安装)选择协议网关接入 QQ 官方机器人。
- **Web 控制台**：启动后在浏览器打开 `http://127.0.0.1:6801/web/`（API 默认端口 6800），完成机器人、规则与 AI 的全部配置。
- **多机器人托管**：多个机器人可同时在线服务同一群组，按权重分摊处理。

> ⚠️ **安全提示**：控制台当前没有登录密码与账号体系，能打开网页即可操作全部功能。请只部署在可信的本机或内网，不要把上述端口开放到公网；确需远程访问时，请自行加装带访问控制的反向代理。

## 仓库内容

- [`docs/`](./docs/index.md) — 产品手册正文与图片，网站 <https://help.tensuu.com/> 的内容来源。
- [`skills/tensuu/`](./skills/tensuu/SKILL.md) — 公开 Agent Skill，推荐通过 Agent + 本 Skill 安装、配置和日常管理群管家，控制台仍可手动操作。

## 获取与安装

推荐通过 Agent + 本 Skill 完成安装、配置和日常管理，控制台仍可手动操作；下面先从安装 Agent Skill 开始。

### 让 Agent 安装（推荐）

第一步，把这句话粘贴给你的 Agent：

> 请从 https://github.com/TensuuAI/TensuuManager 获取 `skills/tensuu/`，按你当前客户端的 Skill 安装方式安装或更新天枢群管家 Skill，保留其他 Skill，如发现本地自定义修改则先询问我，并确认安装或更新结果。

第二步，对装好 Skill 的 Agent 说出目标，例如：

> 帮我把天枢群管家安装到 `D:\tensuu\`。

位置由你给定时直接按给定位置安装，未指定才与你确认；从官方 Releases 下载并校验发布包，启动后验证接口可达，不会覆盖已有安装和数据。

### 手动安装

1. 到 [Releases](https://github.com/TensuuAI/TensuuManager/releases) 下载最新发布包（当前仅提供 Windows 64 位）。
2. 按[首次使用：安装并启动](https://help.tensuu.com/快速入门指南/首次使用.html)放到目标位置、启动并核对安全边界。
3. 按[连接机器人](https://help.tensuu.com/快速入门指南/连接机器人.html)接入 OneBot 实现端并同步群，再按[完成第一次配置](https://help.tensuu.com/快速入门指南/完成第一次配置.html)启用第一批功能。

已安装的实例可在控制台的「公告管理」页检查更新。支持自动升级时，程序会下载并校验更新包；下载完成后可选择立即重启安装或稍后再安装。升级保留现有配置与数据，具体操作与失败处理见[应用公告与检查更新](https://help.tensuu.com/功能模块详解/29_公告管理.html)。

### 没有现成的机器人账号登录方案？

群管家通过 OneBot 协议与机器人账号通信，账号登录由 OneBot 实现端完成。已经在用 NapCat、LLBot、SnowLuma 等个人号实现端的，按[连接机器人](https://help.tensuu.com/快速入门指南/连接机器人.html)接入即可。没有现成登录方案时，可以让 Agent 下载部署一个协议网关，配合 QQ 官方机器人使用。下表按常见场景列出可选项，是否部署、部署哪个由你决定。

| 网关 | 协议 | 适合谁 |
| --- | --- | --- |
| [Gensokyo-NewQQ](https://github.com/Te-River/Gensokyo-NewQQ) | OneBot v11 | 只接 QQ 官方机器人的首选：部署轻量、功能较全，对官方接口持续适配 |
| [OneBots](https://github.com/lc-cn/onebots) | OneBot v11 / v12 / Satori | 以后还想接 Telegram、Discord 等多平台的首选 |
| [qbob](https://github.com/Loping151/qbob) | OneBot v11 | 一个服务统一配置、管理多个 QQ 官方机器人 |
| [Gensokyo-v2](https://github.com/StarHanami/Gensokyo-v2) | OneBot v11 | 进阶备选，其他网关不满足特定群管理、富媒体消息或兼容需求时可以尝试 |
| [Gensokyo](https://github.com/Hoshinonyaruko/Gensokyo) | OneBot v11 | 历史版本，已稳定运行的继续用，新装优先 Gensokyo-NewQQ |

拿不定时，只接 QQ 官方机器人选 Gensokyo-NewQQ，要多平台选 OneBots，要多机器人选 qbob，有特殊需求再试 Gensokyo-v2，老环境不迁移继续用 Gensokyo。各网关的能力以各自官方仓库的当前说明为准，不代表天枢群管家对它们的兼容承诺；群管家当前支持 OneBot v11 / v12，不支持 Satori，接入用网关的 OneBot v11 / v12 出口。QQ 官方机器人与个人号在能力上有差异，以腾讯开放平台的说明为准。

选定后告诉 Agent 用哪个网关，它会读该网关的官方文档准备依赖、下载与配置；QQ 开放平台的注册、创建机器人、扫码验证需要你本人完成，AppID、Token、AppSecret 等凭据保存在网关本地，不要贴进对话。

## 让 Agent 协助管理（Agent Skill）

安装这个 Skill 后，你可以直接告诉 Agent（如 Claude Code、Codex、ZCode）想怎么管理群，让它帮你配置功能、处理日常事务或排查问题。

你可以让它做这些事，也可以按自己的目标直接描述：

- 为一个新群准备欢迎、入群审核和广告治理。
- 安排每周活动提醒，补上大家常问的问题。
- 排查问答为什么不回复，修好后说明原因。
- 查看最近的广告情况，把监控力度调到合适。
- 整理一段时间内的群运营和处置记录。

### 安装或更新 skill

安装语句见[获取与安装](#获取与安装)的「让 Agent 安装」；已装过的实例可直接说「更新天枢群管家 Skill」。

## 文档

完整使用手册：**<https://help.tensuu.com/>**

- [产品介绍](https://help.tensuu.com/产品概述/产品介绍.html) — 天枢群管家是什么、适合谁、边界在哪
- [工作方式与作用范围](https://help.tensuu.com/核心概念/工作方式与作用范围.html) — 机器人、连接、群与方案的关系
- [结果判断与排障](https://help.tensuu.com/核心概念/结果判断与排障.html) — 分清「已保存 / 已触发 / 已生效」，出问题先查这里
- [常见问题](https://help.tensuu.com/快速入门指南/常见问题.html)
- [让 Agent 使用文档](https://help.tensuu.com/Agent使用/让Agent使用文档.html) — 用 llms.txt 与逐页 Markdown 让 AI Agent 协助你使用群管家

手册源码在本仓库 `docs/`，本地入口为 `docs/index.md`，图片在 `docs/public/img/`。下载完整仓库后可以离线阅读 Markdown；正文里以 `/img/` 开头的图片路径，对应仓库的 `docs/public/img/`。只安装 Agent Skill、没有下载完整仓库时，读线上 <https://help.tensuu.com/llms.txt> 即可。

## 反馈与交流

- 用户 QQ 群：**339290132**
- 提问前建议先查[常见问题](https://help.tensuu.com/快速入门指南/常见问题.html)与[结果判断与排障](https://help.tensuu.com/核心概念/结果判断与排障.html)；反馈时请附上版本号与现象描述，涉及报错时附日志。

## 相关链接

- 产品主页：<https://tensuu.com>
- 使用手册：<https://help.tensuu.com>

## 项目状态

- 当前所有版本均为**开发预览版**，最新版本以 [Releases](https://github.com/TensuuAI/TensuuManager/releases) 为准，各版本变化见对应的 Release Notes。
- 发布包当前仅覆盖 Windows x64 平台。
- 本仓库承载产品介绍、产品手册、Agent skill 与版本发布，不包含产品程序源代码。
