# 竖屏视觉合同（9:16 · 1080×1920）

1080×1920，30fps，`format: "portrait"`；缺省沿用此配置。保留现有 `Paper` 三栏竖版报纸舞台、高层叙事场景（`Photo` / `Metric` / `DataComparison` / `EvidenceFocus` / `RelationSteps` / `EditorialGraphic`）、`900×900` 动效组件、`1000×H` 教学黑板及 [16 套竖屏预设](collage-presets.md)。既有预设用于参考，不限制语义构图。

主要阅读路径由上到下；图表不得用横屏密度挤进窄画面。字幕、安全区（前景动效 `y: 340..1430`）、品牌定位、入场距离和转场中心按竖屏设计，并在手机显示尺寸看实际文字。

## 与横屏同步的 1.13.0 拼贴与转场升级

- `CollageStage` 同步支持 `entry.kind: "spring"` 弹性入场、`photo` 的 `attachment: "double-tape"` 对角双胶带与 `labelStyle: "badge"` 红底角标、`ambient: true` 背景视频与侧/下栏分步动画并存、`compare` 的 `clipToBox: true` 局部对比卡、`evidence` 的 `showOutline` 红框预瞄与 `summary`/`summaryAt` 摘要条、`relations` 纵向图文关系链，以及 `collage.tint` 章节纸面染色。
- 当 `collage` 子节点动画均在转场窗口外完成时，可通过 `motion-plan.json` 的 `active_window` 绑定真实子节点运动区间，合法衔接 `color-wipe` 与 `iris` 全屏转场。
- 改动任何共用组件必须运行竖屏全量回归，不得更新基线来掩盖退化；竖屏新增能力须同步在横屏建立对应原生宽屏规则。
- **1.17.0 竖屏动效与卡片规范**：18 种新增模板动效（撕边黑纸带、多源剪报堆叠、红印章累加、红笔删除线、半圆点阵占比图、矩形点阵墙、高反差横向对决条、概率环形徽章、大数箭头跳变、底牌扇形摊牌、大号红 `✕`/蓝 `✓`、打字机提问条、整屏红/蓝洗色+滚动快讯条、机械翻牌日期等）的竖屏 `1080×1920` 坐标与复现配方见 [模板动效实战手册](../template-motion-cookbook.md)。竖屏卡片内 Logo/图标高度占卡片 `40%–55%`（去多余白框），仅展示当镜口播提及的实体；证据原件全貌停留 `0.4–0.8s` 即推近高亮。
