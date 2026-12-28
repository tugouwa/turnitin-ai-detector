# Site memory

<!-- site-memory/1 -->

What this site's agents (the engineer, its repairs, the designer and the maker) decided and learned, so a mistake fixed once stays fixed.
Every build, repair and design run reads it first. It is your file: edit, add or delete any line, and add sections of your own.
One line per entry: `- date · what — why: reason (from where)`.
An owner decision that relays your words reads `- date · intent — owner's words: "…" — examples, not rules: … — why: …`: your words kept verbatim, the intent in one sentence, and what you named only as an example.

## Owner decisions
- 2026-12-28 · 安静时段：每天 UTC 14:00–18:00 不做自动改动、发布或重试；站上工作安排在 18:00 UTC 之后执行 — owner's words: "下午两点到六点不要工作。 晚上六点以后你再开始工作" — why: 业主明确要求下午2点到6点（UTC）不工作，6点后再开工 (from dijiang:turn_143c9d43648b452f876c)

## Never do
_(none yet)_

## Product decisions
_(none yet)_

## Open issues
_(none yet)_

## Lessons
- 2026-12-21 · 工具循环必须在 900px 高内完整可见：result 时刻把粘贴框收缩到约 110px，而不是让结果把主按钮挤出首屏；每时刻的控件态（hover/focus/active/aria-disabled 提示文案）要写进组件规格，否则渲染测量会逐项打回。 — why: turn 1 首页渲染测出 fold-action、controls:states、controls:contrast、controls:answer、error-state 五类阻断；修复全部落在 design_system.variant_defaults 与 Components 规格后复检通过。 (from run_87459b0b-ad7-design)
