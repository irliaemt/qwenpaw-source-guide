# 研笺 · 资料研读工作台

[在线使用](https://irliaemt.github.io/qwenpaw-source-guide/) · [源码导航](source.html) · [新增 QwenPaw 技能](QwenPaw/src/qwenpaw/agents/skills/research_notes/)

载入示例或上传文字 PDF、DOCX、Markdown 和 TXT，输入主题，执行检索并逐条核对出处。多文档对照要求保留至少两个来源。导出纯文本报告。刷新后清空，示例为教学数据。

本地预览运行 `python -m http.server 8000 --bind 127.0.0.1`，访问 http://127.0.0.1:8000/ 。浏览器工作流借鉴上游技能分工，复用知页的文档解析与分组，调用本地字词匹配和摘录工具。每份最多取三条，可能误匹配或遗漏同义表达。网页没有启动 Python 服务、LLM 或多智能体推理。vendor 含 PDF.js 4.10.38 和 fflate 0.8.2 及其许可。

本地独立扩展由 AI 辅助实现。可运行 `python -X utf8 QwenPaw/src/qwenpaw/agents/skills/research_notes/extract.py 记忆 README.md` 检查 TXT/Markdown 的行号与原文。尚未验证 QwenPaw 运行时自动调用。下方为上游与原有导航扩展。

# QwenPaw 1.1.1b2 · 智能体工程与源码查询扩展

[打开工程](QwenPaw/) · [中文运行说明](QwenPaw/README_zh.md) · [网页演示](https://irliaemt.github.io/qwenpaw-source-guide/)

## 源码阅读顺序

1. [智能体管理](QwenPaw/src/qwenpaw/app/multi_agent_manager.py) 与 [运行器](QwenPaw/src/qwenpaw/app/runner/runner.py)
2. [工具审批](QwenPaw/src/qwenpaw/agents/tool_guard_mixin.py) 与 [记忆管理](QwenPaw/src/qwenpaw/agents/memory/reme_light_memory_manager.py)
3. [消息队列](QwenPaw/src/qwenpaw/app/channels/manager.py) 与 [定时任务](QwenPaw/src/qwenpaw/app/crons/manager.py)
4. [控制台](QwenPaw/console/) · [测试](QwenPaw/tests/) · [部署](QwenPaw/deploy/)

QwenPaw 目录基于上游快照，新增 research_notes 技能。[source_evidence](source_evidence/) 是独立扩展。在仓库根目录运行 `python source_evidence/lookup.py reload --root QwenPaw` 即可查完整源码。下方 sample 仅用于离线示例。网页未运行完整 Agent。

## QwenPaw 源码证据助手

针对“重载时先关闭旧实例吗”等源码问题，给出可核对的文件、行号及代码片段。基于内置 QA_source_index 技能的主题导航思路，新增离线证据查询和缺失处理。

## 30 秒演示
在本目录运行 `python source_evidence/lookup.py reload`，观察启动、替换、清理三条语句的位置。换成 memory、queue 查看其他主题，换成 unknown 观察不支持的主题。仅需 Python 3.10+。

sample 只含上游关键语句，保留原行号，省略其他行，不能作为完整程序运行。输出 sample=true 表示节选模式。真实代码查询示例为 `python source_evidence/lookup.py reload --root "D:/QwenPaw-main"`。

## 扩展方式
source_evidence 包含技能说明与只读脚本，可作为自定义技能目录供 QwenPaw 加载。仅检索三个固定文件。匹配语句只说明源码位置，版本变化、语句重名或跨行书写都可能影响结果。尚未验证 Agent 自动选用技能或实际服务行为。

## 来源与修改
[QwenPaw](https://github.com/agentscope-ai/QwenPaw) 本地快照 0e3994401894cb4ec71a5a65d0d51f9a15641528，Apache-2.0，见 LICENSE。技能说明基于 agents/skills/QA_source_index/SKILL.md 改写，sample 为明确标注的修改节选，查询脚本由 AI 辅助编写。
