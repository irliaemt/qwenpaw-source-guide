---
name: source_evidence
description: "查找 QwenPaw 的工作区重载、记忆后端、队列消费实现，引用本地源码原文与行号。"
---
# 源码证据查询
基于 QwenPaw QA_source_index 改编。新增限定文件和符号的只读查询及证据不足处理。

用户询问运行机制时，按主题选择 reload、memory 或 queue。用本技能目录中的 lookup.py 查询用户指定的本地 QwenPaw 仓库根目录，例如 python lookup.py reload --root "仓库根目录"。只传入上述固定主题。未指定仓库时先说明只能用样例，不能将样例当成用户版本。
将返回记录的 path、line 和 text 一同列出，再解释它能证明什么。遇到 missing 或 unsupported 时说明缺失的信息，禁止编造行号。只有定义位置时不能推断运行结果或性能。
