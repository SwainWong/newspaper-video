---
name: newspaper-video
description: 制作或修改旧报纸、照片拼贴、图钉胶带、动态数字与时间轴风格的 Remotion 讲解视频；使用内置素材、样式参数和可运行模板。适用于复用报纸拼贴视觉风格，不承担通用剪辑或发布账号操作。
metadata:
  version: "1.15.0"
---

# 报纸拼贴视频

交付可播放视频及独立可编辑工程。支持竖屏 1080×1920 与横屏 1920×1080、30 fps；缺省竖屏；品牌和时长沿用用户要求；主语言、字幕及配音工具必须有用户明确选择，不默认。现有项目返修优先在项目内操作，保留原文件。

## 新闻短片策划、返修与封面

开始分镜前读取[逐项制作与验收规则](references/episode-editing.md)。剪辑按同一份规则核对素材唯一性、AI 配图占比、原声选段与口播的直接关系、趋势图节点及全片引文可读性。交片时复查自然语速、指定片尾、频道封面和双语稿交付范围。

## 先路由画幅合同（横竖分治、风格同源、同步升级）

先读[共用内容与双画幅同步合同](references/formats/common.md)，再按用户画幅读取[竖屏视觉合同](references/formats/portrait.md)或[横屏视觉合同](references/formats/landscape.md)。竖屏与横屏各自拥有独立的舞台模块、分栏几何与预设目录，共享报纸拼贴视觉母题与核查/声音合同；每次新增展示方式或动效须在双画幅同步实现与验证，禁止把一侧坐标直接拉伸到另一侧。

## 必须先完成入口与脚本确认

先执行[制作流程与开工条件](references/production-workflow.md)：确认主语言、字幕模式/语言、配音工具；调研并交中英文对照的口播/画面审稿包，逐句排除制作过程话语及回应用户要求的辩解；核查在写稿前完成，非必要未证实说法直接省略，必要限定自然并入具体事实。用户确认具体脚本版本后才能生成视频。先钩子、再短 IP 过渡、再主体。按口播含义选择真实图片、数据图表、关系动画或证据解释；至少一半内容场景有实质图片/视频，图片与图表、关系同场结合；不能做图片轮播PPT。第一秒用主体影像抛出话题。所有同类镜头一并检查。声音按[音频制作](references/audio-production.md)提供独立 BGM/SFX/VO 并试听。

## 先看实际风格

先看 [三部参考视频的镜头研究](references/origin-study.md)，再打开 [样例画面](assets/previews/style-preview.png)、[20 秒静音样片](assets/previews/style-demo.mp4) 和 [风格与素材说明](references/style.md)。样片为模板自身效果，不是参考原片的像素复刻证明。核心是稳定旧报纸背景、照片白边及图钉/胶带、黄色标题纸条、红色标签、短语字幕、随讲述分步揭示。

## 语义、节奏与固定品牌

制作前读 [语义动画与审查规范](references/semantic-motion.md)：同口径数据比较、按真实声词锚点推进、当前事件素材日期匹配、原件全貌→同源连续平移缩放→黄笔→主语言摘要、手机尺寸避让。SwainTalk 使用内置固定品牌组合，头尾同字体/位置/Logo/slogan，品牌口播前后各至少0.4秒真实停顿。每条关系线有端点和含义；`review-plan.json` 还记录完整场景图像覆盖、前三秒钩子及每次文件变焦，是完整渲染前的记录门禁；`brand_pause_check.py` 另核实际VO分轨停顿，记录与波形必须一致。两者都不是视觉或听审证明。

## 创建与编辑

把本文件所在目录记为 SKILL_ROOT。用下列脚本创建新工程，目标目录必须不存在：

```sh
python3 "<SKILL_ROOT>/scripts/project.py" create "/absolute/path/my-video" --brief "/absolute/path/review/production-brief.json"
```

只在生成的项目里改内容，不把运行状态、媒体或输出写回 Skill。模板不包含本期故事或私人配音；`public/brand/` 包含用户指定的 SwainTalk 品牌包，其他频道不用该配置。运行依赖为 Python 3、Node/npm、Chromium；源代码锁定 Remotion 4.0.540，已用 Node 22 验证。

1. 读取用户文稿和媒体，确定每句对应的画面、证据及来源。真实帖子保留作者、时间与上下文；跨语言画面可使用明示译文的图卡，先展示引用全貌再放大关键段；不要手绘假帖子。角色介绍一次说明插画/化名，之后以角色职务为主。
2. 按 [时间线接口](references/timeline.md) 编辑 `src/timeline.json`；将使用的素材和已有配音复制到 `public/`，使用相对文件名。完整配音的实测时长决定帧长，不为凑目标截断或硬拉伸。若用户要求频道 IP 开头和结尾出现，须核对它在画面与口播中均出现，并纳入总时长及字幕。未提供配音时，必须使用用户选定并经试音确认的工具与音色；不可静默换成系统声或用静音稿充当成片。
3. 竖屏（`1080×1920`）与横屏（`1920×1080`）均具备原生报纸舞台（`Paper` / `LandscapePaper`）、高层声明式场景（`Photo` / `Metric` / `analysis` / `editorial` 各自按画幅分栏，绝不拉伸）以及自由拼贴 `CollageStage`（竖屏参考 [16 种版式](references/collage-presets.md)，横屏参考 [12 种宽屏版式](references/landscape-presets.md)）。横屏支持 `1600×640` 原生宽屏 1.8 动效（含 `chapter-tint`）与 `1600×720` 原生宽屏 1.9 教学黑板。先看 [时间线接口](references/timeline.md) 的字段与示例；真实文件画面必须从原始来源截取并保留机构/时间，示例插画不能充当来源。改风格时使用 `src/theme.json` 的颜色、字幕和运动参数；纸纹/图钉/胶带是模板实际引用的 `public/*.svg`。需要禁止SVG的项目按用户约束换素材，不自行豁免。
4. 安装依赖后验证、抽帧、渲染。依赖安装可能联网；浏览器不可用时传入本机Chrome路径。

```sh
cd "/absolute/path/my-video"
npm ci
npm run check
python3 validate_timeline.py src/timeline.json
python3 "<SKILL_ROOT>/scripts/project.py" still . --frame 240
python3 "<SKILL_ROOT>/scripts/project.py" render .
```

`--browser /absolute/path/to/chrome` 可加在 still/render 命令后。不同主机字体可能不同；若用户提供授权字体，把字体包含到项目并实测排版。

## 来源原件与可执行制作门禁（1.9.4）

按 [来源、实体与口播合同](references/source-production-contract.md) 制作。新闻、政府及 X 归因句必须展示可核验原件或短原文引语，包含发布者、日期和原始链接。政府可使用同一事件的发布会照片；X 必须核实原帖；跨语言译卡按下述 1.11 规则展示。素材展示不加冗余身份或制作标签：清晰 Logo 不重复名称或 official logo，照片不写 Source photo / opinion is explicitly identified 等内部说明。出处保存在工程记录，只有必要的新闻归属、日期及防误认说明上屏。摘要卡和 Logo 不构成报道证据，禁止伪造截图；缺来源则门禁失败或删去该句。实体条目可选用左文右图的 `entity-item`，不强制给每个分类项加图；已获认可的照片与文字列表布局优先保留，折线图事件使用实际观测点 `eventMarkers`，图表同步不代表因果。口播与字幕不用分号，限定语自然简短。改正读音后重做受影响配音、字幕时序并真实试听。

## 检查与交付

先核场景切换、阶段中间帧、证据身份及时间、字幕与角色标签的避让，再看手机尺寸。需要试听的口播/BGM/SFX单独说明实际检查范围。解码、ASR、音量或静帧不能写成真实看听通过。若缺少感知能力，明确指出具体缺口并交可复核候选，不反复渲染同一文件假装进展。

交付 MP4、工程路径、来源及使用范围记录；发布平台需要时另做封面、标题、描述。GitHub README用最终成片提取的3–5段GIF展示动画，另附完整MP4入口；见语义规范中的交付记录。视频制作授权不包含自动上传。默认不启动常驻服务器；工作结束不留下无用后台进程。

## 其他平台

按 [平台适配与安装](references/platforms.md) 使用同一目录或ZIP。核心指令不依赖 Codex 特有工具；`agents/openai.yaml` 仅用于 Codex 展示。Claude 网页/Cowork 和 WorkBuddy 的可用运行环境必须实测，格式兼容不等于已完成这些客户端的执行验收。

## 参考风格与组合检查

设计动画前读取 [5/6/7参考研究](references/origin-study-567.md) 和 [动效合同](references/motion-contracts.md)。效果选择使用 `references/motion-catalog.json`；1.8已实现13种新增效果；通过 [可执行接口](references/motion-api.md) 配置 scene.motion 和 transitions。以后新增的recipe仍不得冒充实现。用 `scripts/motion_gate.py motion-plan.json` 检查时序与冲突，完整render自动要求此计划。截图只确定构图，运动与声音不得由单张截图推断。

## 自由拼贴版式与像素回归（1.9）

固定上中下不能表达布局时，使用 [Collage API](references/collage-api.md)、[竖屏16种版式](references/collage-presets.md) 与 [横屏12种版式](references/landscape-presets.md)。4801窄条比较和4803主画面比较分开；4806核心短语、钱包和投票箱分层。双画幅同步支持 `spring` 弹性入场、对角双胶带与红底角标、标题轮廓填色、延迟关系徽章、`clipToBox` 局部对比、`ambient` 视频与侧栏动画协同、`relations` 图文关系链、`collage.tint` 章节色层、卡片二次移位与节点动作锚定SFX。每个节点写明含义、区域、时序，检查入场/旋转/移位轨迹、字幕及焦点冲突。全场collage与旧布局互斥；当相邻collage的子节点动态均避开转场区间时，可通过 `active_window` 绑定真实子节点运动窗口并衔接 `color-wipe` / `iris`。

先读 [像素对齐研究](references/pixel-reference-study.md) 与 [六组音画组合](references/reference-av-combinations.md)：截图构图、源视频实际运动和作者设计的替代音效是三类证据。`scripts/collage_demo.py`可创建合成组件测试；`scripts/pixel_compare.py`生成哈希绑定对照图/差分，复用照片/纸纹不得计入重绘图形精度。原片29fps与模板30fps要转换；4805–4808缺可靠视频前景匹配，不能宣称恢复其原始运动。

## 人物、读音、证据特写与现场原声（1.11）

每期逐项执行[编辑与视听复核规范](references/newsroom-review.md)。首次口播交代人物身份；逐段校读语音；全部文字证据同源连续推近、逐行标亮；受众语言译卡绑定原件；每期至少一段、通常一至两段相关第三方动态视频，优先留出原声与字幕。

## 片尾点赞订阅引导与频道封面规范（1.14）

- **片尾固定品牌页与点赞订阅胶囊按钮**：SwainTalk 视频片尾（最后一个 `kind: "brand"` 场景）必须复用与片头相同的 `BrandLockup` 锁版（同报纸底纹、原版 Logo 与双行口号），并通过 `scene.brandCta`（`likeAt` / `subscribeAt` 对齐口播）在口号正下方依次呈现**暖白圆角胶囊 `[👍 Like]`** 与 **绯红圆角胶囊 `[▶ Subscribe]`**，视觉标准见 [片尾参考图](assets/references/outro-cta-reference.jpg)。
- **频道 Shorts 封面风格**：制作 Shorts 封面前必须读取 [Shorts 封面视觉规范](references/shorts-cover-style.md) 并对照内置 3 张已发布频道封面样本（`assets/references/covers/`），采用撕边红底大字 + 黄色标签 + 白边撕边主体拼贴（或高反差暗黑炭灰海报），严禁退化为平淡的简报图文卡片。

## 非纯文字画面与 Incompetech 配乐规范（1.15）

- **禁止纯文字画面（每镜至少 1 个 Logo 或图片/图标）**：除独立品牌锁版页外，**每一个画面、每一张概念对比卡或清单卡中都必须包含至少一个真实图片、品牌 Logo 或高辨识度实体图标/Emoji**，严禁出现纯文字排版画面。例如生活场景 `Driving` 配汽车图标、`At home` 配房屋图标、`At the store` 配超市/购物车图标；基金或行业清单配对应板块图标或代表企业 Logo。
- **Incompetech 署名免费配乐规范**：背景音乐优先从 [Incompetech Royalty-Free Music](https://incompetech.com/music/royalty-free/) 选用 **CC-BY 署名即可免费使用** 的无歌词配乐，并在发布描述与 `SOURCES.csv` 中完整保留标准署名（曲名、Kevin MacLeod (incompetech.com)、Licensed under Creative Commons: By Attribution 4.0）。选曲兼顾短视频的**快节奏推进与感官刺激度**，遇到讣告、危机等沉重题材时优先挑选兼具**悠扬/沉重弦乐或铜管质感**与**强节奏驱动（Driving Pulse）**的曲目。
