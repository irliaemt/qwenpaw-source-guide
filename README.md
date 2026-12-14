[打开交互演示](https://irliaemt.github.io/qwenpaw-source-guide/)

# QwenPaw 源码证据助手

针对“重载时先关闭旧实例吗”等源码问题，给出可核对的文件、行号及代码片段。基于内置 QA_source_index 技能的主题导航思路，新增离线证据查询和缺失处理。

## 30 秒演示
在本目录运行 `python source_evidence/lookup.py reload`，观察启动、替换、清理三条语句的位置。换成 memory、queue 查看其他主题，换成 unknown 观察不支持的主题。仅需 Python 3.10+。

sample 只含上游关键语句，保留原行号，省略其他行，不能作为完整程序运行。输出 sample=true 表示节选模式。真实代码查询示例为 `python source_evidence/lookup.py reload --root "D:/QwenPaw-main"`。

## 扩展方式
source_evidence 包含技能说明与只读脚本，可作为自定义技能目录供 QwenPaw 加载。仅检索三个固定文件。匹配语句只说明源码位置，版本变化、语句重名或跨行书写都可能影响结果。尚未验证 Agent 自动选用技能或实际服务行为。

## 来源与修改
[QwenPaw](https://github.com/agentscope-ai/QwenPaw) 本地快照 0e3994401894cb4ec71a5a65d0d51f9a15641528，Apache-2.0，见 LICENSE。技能说明基于 agents/skills/QA_source_index/SKILL.md 改写，sample 为明确标注的修改节选，查询脚本由 AI 辅助编写。
