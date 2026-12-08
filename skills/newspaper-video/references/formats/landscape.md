# 横屏视觉合同与原生宽屏能力（16:9 · 1920×1080）

1920×1080，30fps，timeline / production-brief / motion-plan 均写 `format: "landscape"`。所有 `box`、`captionBox`、转场 `center` 使用此画布坐标。横屏拥有独立的舞台与排版实现（`src/landscape-stage.tsx` + 各组件宽屏分支），不得把竖屏整体拉伸、裁切或居中加空白伪装成适配。

## 1. 横屏报纸版面舞台与安全区

- **原生宽幅报纸底版（`LandscapePaper`）**：`-0.65deg` 微倾角旧报纸纸面、宽幅报头栏（`masthead` + 右侧斜体导语 `paperDeck`）、副刊眉题栏（`eyebrow` / `sectionLine`）、四栏低对比度报纸正文底纹与示意底图框；非品牌场景默认启用顶部 6px 红色阅读进度条（可通过 `showProgress` 控制）。
- **版面安全区**：主体建议距左右边缘 `64–84px`；高层场景标题条位于 `y: 132..218`，前景内容区位于 `y: 130..895`（有标题条时 `y: 236..876`）；字幕建议 `[160, 900, 1520, 130]`，字号 `42–48px`、双语次行至少 `30px`；右下角频道 Logo 与字幕隔离；品牌场景使用实际频道 Logo 及原 slogan。表格/图例/来源通常至少 `22–28px`，在 `960×540` 预览实际检查。

## 2. 双轨叙事语法：高层宽屏场景 + 自由拼贴 Collage

1. **高层声明式宽屏场景（`LandscapeSceneLayer`）**：
   - **故事镜头**：支持黄色标题条、带 `spring` 弹性物理 + 对角双胶带/图钉 + 红底角标的 `<LandscapePhoto />`（单图居中宽幅、双图左右并列、图文左右双栏自动切换）、`visualBeats`、立体阴影 `Metric`/`counter`/`metricBeats`、`detail`、`nestedNotes`、`ComparisonBars` 与横向 `TimeLine`。
   - **深度分析（`scene.analysis`）**：`data` 采用左主对比条 + 右侧黄色 `KEY TAKEAWAY` 卡片；`evidence` 采用左侧同源原件视窗（红框预瞄 → 连续推近 → 黄笔高亮）+ 右侧 `KEY POINT · EDITORIAL SUMMARY` 摘要栏；`relations` 采用横向单排（2–3 步）或 `2×2` 网格（4 步）图文箭头因果链。
   - **编辑室组件（`scene.editorial`）**：`document` 左公文缩放 + 右黄色提要栏；`schedule` 横向大字日期轴；`relations` 宽幅三角虚线关系图。
2. **自由拼贴（`CollageStage`）与 [12 套横屏预设目录](../landscape-presets.md)**：
   - 支持 `photo`（含 `entry.kind: "spring"`、`attachment: "double-tape"`、`labelStyle: "badge"`，以及 `video: true, ambient: true` 让左侧实拍视频与右侧分步要点/图表自然并存）、`text`（含 `inkReveal`）、`compare`（支持 `clipToBox: true` 半屏对比卡，不再锁死整屏 1920 碰撞）、`evidence`（支持 `documentLabel`、`showOutline` 红框预瞄与底部 `summary`）、`relations`（横向/`2×2` 网格图文箭头链）、`table`、`line-chart`（含 `revealStops` 与 `eventMarkers`）、`entity-item`、`timeline`、`icon` 及 `collage.tint` 章节色层。
   - 预设目录见 `references/landscape-presets.json`，可通过 `python3 scripts/landscape_demo.py /new/dir` 生成完整 16:9 合成工程。

## 3. 11 个动效组件、3 个教学黑板与全屏转场（1.13.0）

- **1.8 全部 11 个动效原生宽屏化**：在横屏中同时支持 `1:1` 方形 `box`（兼容 `900×900`）与 **`2.5:1` 原生宽屏 `box`（如 `[160, 220, 1600, 640]` 或 `[210, 200, 1500, 600]`）**，渲染 `1600×640` 宽屏版式（左图右阶段卡的 `stage-curve`、双列大卡 `checklist`、左曲线右差值面板的 `market-line`、1440px 宽幅 `threshold`、带右侧范围牌的 `calendar-flip`、16:9 胶片框+侧边档案卡的 `film-frame`、双列 `keyword`、左右图文 `icon-metaphor`、宽排 `date-tiles`），并正式开放横屏背景 `chapter-tint`；门禁继续拒绝任意非等比拉伸比例。
- **1.9 全部 3 个教学黑板原生宽屏化**：当 `board` 节点宽高比 `>= 1.45`（如 `1680×756` 或 `1600×720`）时，自动启用 `viewBox="0 0 1600 720" preserveAspectRatio="xMidYMid meet"` 原生宽屏排版（全宽四阶段曲线、左 2×4 状态矩阵+右 2×2 副图的八项检查板、左主副行情+右评分与差值栏的市场黑板），全面放大注脚与标签字号。
- **内容切镜全屏转场（`color-wipe` / `iris`）**：横屏 `color-wipe` 横向行程按 `1920` 计算，`iris` 默认中心 `[960, 540]`。只要前后 `collage` 镜头的子节点动态（变焦、入场、行揭示等）均在转场 `[start, end]` 窗口之外完成，即可在 `motion-plan.json` 中通过 `active_window` 绑定真实子节点运动区间，在内容镜头之间平滑使用 `color-wipe` 与 `iris`。

## 4. 验证与同步升级边界

- 每次横屏或竖屏新增展示方式与动效时，双画幅同步更新规则、验证器、单测与抽帧检查。
- **1.17.0 横屏动效与卡片规范**：18 种新增模板动效的横屏 `1920×1080` 左右分栏/宽幅矩阵原生复现配方见 [模板动效实战手册](../template-motion-cookbook.md)。横屏多卡面板与实体项右侧 Logo/图标高度须占卡片高度 `40%–55%`（透明矢量去框直出），严禁放当镜口播未提及公司的 Logo；证据原件全貌建立仅 `0.4–0.8s` 即迅速放大划重点，同步配右侧大字结论实现静音 ≥70% 可懂度；小跨度日期不强用 `calendar-flip`，改用机械翻牌日期或事件印章。
- 几何校验、SSR 与合成样片不代替正常速度连续观看、真实听音和主理人最终验收。
