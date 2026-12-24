# transcripts/ · 本次 AI 制作记录

这个目录按参赛者（用户）要求，记录了《霓虹河谷小镇》在 2026-12-24 这一次制作会话中的工作过程：

| 文件 | 内容 |
| --- | --- |
| `build-log.md` | 制作全流程时间线：拉取 kit、架构与实现、冒烟测试、playtest 发现的问题与修复、截图调构图、构建验证、HTTP 验证、打包与推送尝试 |
| `decisions.md` | 关键设计与工程决策（为什么拆 14 个脚本、六站委托结构、确定性截图、碰撞与路线、原创性边界等） |
| `prompts.md` | 用户需求原文要点与本轮采用的执行约束（含「不要自行提交比赛」「模型要求」等） |
| `test-report.md` | 最终验证报告（22 步 playtest、烟雾测试、截图导出、构建确定性、HTTP、性能），含最终哈希与文件清单 |
| `test-report.json` / `shots-report.json` | `scripts/test.mjs`、`scripts/shoot.mjs` 的原始 JSON 报告副本 |

## 重要声明：本目录不是 harness 原始会话日志

- 本目录是**事后整理的工作记录**（Markdown 文本 + 自测脚本报告），不是 Claude Code / Codex / Cursor 等 harness 落盘的原始 JSONL 会话日志，也不包含模型 token 用量记录。
- 当前执行环境为豆包工作模式（Doubao Work）本地代理会话，不向代理暴露底层原始会话日志，也不支持导出 `makefun bundle`。
- 因此，如果 Make.fun 的 **Transcript gate** 要求提交「harness 记录的原始会话（session logs，含 usage 与 run record）」，请「小梦」用平台真实会话记录完成上传；本目录**不能替代**官方会话日志。我们不会伪造 harness 日志或 token 用量。
- 用户原始要求是「transcripts/ 放本次 AI 制作记录（把你自己的工作过程记录成文件）」，本目录即按此执行，供人工复查、后续提交时参考。