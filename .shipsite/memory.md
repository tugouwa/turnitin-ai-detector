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
- 2026-12-28 · 设计方向「改卷人书桌 / The grader's marker」：冷灰蓝底 #F3F5F9、墨navy #182030、莓红 #A8235C 荧光高亮，Source Serif 4 标题 + Public Sans 正文；签名母题=莓红高亮条只落在"被划过的字"（结果旗标与标志三线加高亮条同源）。 — why: Hemingway 借势（粘贴后逐段高亮+计数轨）但配色字体全站自有；首屏渲染一次通过，工程与 QA 以此为准。 (from run_9443d66e-912-design)

## Open issues
- 2026-12-28 · 渲染实测修复已写入契约：控件边线必须 #7C8699（#D5DAE4 只有 1.4:1 是阻断）、次按钮需 :active、工具需画 error 时刻（警告条在粘贴框下）、手机 390 页眉不得横向滚动（链接换行、字标 nowrap）。 — why: 首页 render measured_broken 四项，均以 design_system.components / navigationModel / first_screen_brief 修复承载，首页不重画。 (from run_9443d66e-912-design)

## Lessons
- 2026-12-28 · 本站事实唯一出处：免费上限 10,000 字符/次只在首页工具描述 fineprint 出现一次；who runs it 只在 how-it-works；limitations 独占误报/漏报/burstiness；付费档价格只在 /pricing/ 卡片。10,000 超限只警告不拒（P18）。 — why: 冻结文案的事实映射表与全站事实一致性检查要求；上一版草稿曾写 3,000/次+每日 5 次与冻结文案矛盾被推翻。 (from run_9443d66e-912-design)
- 2026-12-21 · 工具循环必须在 900px 高内完整可见：result 时刻把粘贴框收缩到约 110px，而不是让结果把主按钮挤出首屏；每时刻的控件态（hover/focus/active/aria-disabled 提示文案）要写进组件规格，否则渲染测量会逐项打回。 — why: turn 1 首页渲染测出 fold-action、controls:states、controls:contrast、controls:answer、error-state 五类阻断；修复全部落在 design_system.variant_defaults 与 Components 规格后复检通过。 (from run_87459b0b-ad7-design)
