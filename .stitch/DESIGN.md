# Design System: Quake 2 Server Browser - Minimal Pro UI
**Project ID:** 10753389097724269675  
**Design System Asset ID:** `assets/5260904130048381552` (`Q2 Minimal Pro`)

---

## 1. Visual Theme & Atmosphere

**核心美学（Aesthetic Philosophy）：Clean Minimal Pro Utility（极简 · 易用 · 克制的高级感）**

借鉴 Linear、Raycast 与 macOS / iOS 原生效率工具的克制美学，本设计系统做彻底的减法——剔除一切伪极客术语、冗余边框、装饰性徽章与假图表，仅保留《Quake 2》基因中一抹克制的暖琥珀微光，打造直观、安静、耐看且开箱即用的跨端桌面与移动工具：

- **深邃哑光石墨基底**：用接近炭黑的深石墨灰与极微弱的明度阶梯构筑层次，摒弃繁杂线框与炫目霓虹，视觉焦点始终落在服务器在线状态与实时延迟上。
- **充足呼吸感与极简排版**：依靠宽裕留白、清晰字重对比和发丝级分割线组织信息，绝不堆砌冗余组件，打开即用、一眼看懂。
- **双端统一且原生贴合**：桌面端与手机端共用同一套色板、温润圆角（`8px–12px`）与等宽数字规范；桌面端保持纯净的双栏同屏效率，手机端专注单手触控、主从钻取与平台精简设置。

---

## 2. Color Palette & Roles

配色高度收敛，高饱和色调仅以极小面积出现于唯一焦点或状态圆点上：

### Surface & Neutral Hierarchy（表面与中性灰阶）
* **Deep Graphite Canvas (`#0E1013`)**：主画布底层底色，用于桌面端右侧详情舞台、移动端主背景及输入框内嵌底色。
* **Quiet Charcoal Sidebar (`#121418`)**：桌面端左侧服务器列表区域衬底，与右侧画布形成自然而柔和的区域过渡。
* **Elevated Matte Card (`#15171C`)**：一级卡片与浮层表面（玩家战绩卡片、添加服务器模态窗、偏好设置分组卡片、移动端服务器卡片）。
* **Active & Hover Surface (`#1C1F26`)**：选中中的服务器列表项、悬浮按钮与高亮容器表面。
* **Hairline Divider (`#22262F` / `#272A33`)**：极浅的发丝级分割线与卡片微边框，在视觉上保持低调隐形，仅起到柔和界定作用。

### Brand & Semantic Accents（主强调与状态色）
* **Restrained Warm Amber (`#E59035`)**：唯一主品牌强调色，保留对 Quake 2 经典熔岩色调的克制致敬。专用于主行动按钮（“+ 添加服务器”、“确认添加”、“保存设置”、移动端“+”FAB）、设置页选中分段胶囊、活跃开关轨道及纤细人数进度条填充（悬浮提亮态 `#F0A045`）。
* **Muted Amber Glow Surface (`#2D2013`)** & **Warm Cream Ink (`#FAD4A8`)**：极淡的暖琥珀辅助底色与提示文字（用于极轻量标记）。
* **Quiet Signal Green (`#22C55E`)**：在线状态指示点与低延迟（`< 50 ms`）数字提示，克制柔和，不刺眼。
* **Soft Alert Rose (`#EF4444`)**：离线状态、超时提示与危险操作反馈，保持低侵略性的柔和红调。

### Typography Ink Colors（文字层级色彩）
* **Crisp Off-White (`#EDEDED` / `#F3F4F6`)**：页面主标题、服务器名称、玩家名与主要指标数字，柔和不刺眼。
* **Muted Cool Gray (`#8B909A` / `#9CA3AF`)**：副标题、主机名、连接地址、表头、表单提示与底部状态文案。

---

## 3. Typography Rules

* **Headlines & Body (`Inter` + `Noto Sans` / 系统原生 UI 无衬线)**：
  * 放弃夸张的机甲字形，全面采用现代、易读的中英文无衬线组合。
  * 主标题字重 `600`、字距紧凑；正文与说明文字字重 `400–500`，确保在 `800×600` 桌面小窗与手机屏上皆清晰利落。
* **Numeric & Network Endpoints (`JetBrains Mono`, `tabular-nums`)**：
  * **仅在网络地址、延迟（`18 ms`）、在线人数（`6 / 16`）与玩家得分处**使用等宽数字对齐，确保自动刷新时数字跳动不产生横向位移，同时不让界面显得冰冷繁琐。

---

## 4. Component Stylings

* **Buttons（按钮体系）**：
  * **Primary Button**：温润圆角矩形（`8px` 柔和倒角），Restrained Warm Amber (`#E59035`) 填充配深黑文字，无多余装饰边框；按钮仅保留单个干净图标或纯文本。
  * **Secondary / Ghost Button**：透明或极微明度底色（`#1C1F26`）配柔和微边框，悬浮时轻柔提亮（如“立即测速”、“取消”、“立即刷新”）。
  * **Icon & Destructive Action**：紧凑圆角图标按钮（删除按钮默认保持低调中性灰，仅悬浮/点击时呈现柔和警示红）。
* **Cards & Containers（卡片与容器）**：
  * 使用**温润微圆角（`8px–12px`）**与极低对比发丝边框，摒弃厚重实线框与霓虹光晕。
  * **Selected List Item（选中态服务器）**：通过柔和抬升背景（`#1C1F26`）与清晰文字对比来标示当前选中，而非刺眼的粗边框。
  * **Modal Dialog（模态弹窗）**：使用深邃扩散投影与柔和暗化背景遮罩，卡片内部保持宽裕留白（`24px` 内边距）。
* **Inputs & Forms（输入框）**：
  * 暗色内嵌输入框（`#0E1013`）配柔和边框，获得焦点时切换为温润的半透明暖琥珀外环（`#E59035`），IP 地址输入启用等宽字体，下方单行极简提示（`未指定端口时默认使用 :27910`）。
* **Data Displays & Controls（指标与控件）**：
  * **Minimal Progress Bar（极简负载条）**：`3px–4px` 高度的纤细圆角轨道，以单一暖琥珀色滑块表示当前人数占比。
  * **Player Table（玩家列表）**：取消多余头像与花哨状态标签，仅保留“玩家 / 得分 / 延迟”三列，采用极淡的发丝线分隔。
  * **Segmented Control & Switch**：圆角胶囊分段选择器与 iOS/macOS 风格平滑开关，手感直观轻盈。

---

## 5. Layout Principles

### Desktop Layout Strategy（桌面端：默认 `800×600` 及以上）
1. **纯净两栏结构（零冗余侧栏）**：
   * **Top Bar（52px）**：左侧仅显示应用名 `Q2 Browser` 与“在线数量”小绿点；右侧仅放“刷新”、“设置”图标和“+ 添加服务器”主按钮。
   * **Left List（34% 宽）+ Right Detail（66% 宽）**：左栏只显示“名称 + 延迟/状态 + 地图/人数 + IP”；右栏依次呈现“标题与可复制地址 → 三项核心指标（延迟 / 地图 / 人数）→ 干净玩家表格 → 底部一行状态说明”。
2. **极简弹窗与单栏设置**：
   * **添加服务器弹窗**：`440px` 紧凑居中弹窗，仅包含“服务器名称”和“服务器地址”两个输入框与“取消 / 确认添加”。
   * **偏好设置视图**：最大宽度 `640px` 居中单列排版，将“后台刷新间隔”、“新玩家上线通知”、“系统托盘最小化策略”规整为 3 个呼吸感充足的卡片组。

### Mobile Layout Strategy（手机端：单手触控流）
1. **主从钻取 + 极简底栏**：
   * **首页列表**：全宽柔和卡片垂直排列，右侧配备微弱跳转箭头；右下角提供包含单个 `+` 图标的圆形悬浮添加按钮（FAB）；底部仅设“服务器 / 设置”两个主标签。
   * **二级详情页**：顶部“← 返回 + 名称 + 刷新/删除”导航，下方紧接地址复制卡、三列指标卡、干净玩家列表和底部全宽“立即刷新”按钮。
2. **平台减法隔离**：
   * 手机端设置页剔除桌面系统托盘与后台常驻术语，核心只保留“自动刷新间隔”与“新玩家上线通知”两大块，触控热区全部 ≥ `44px–48px` 并适配顶部/底部安全区。

---

## 6. Screen Inventory & Implementation Notes

### Generated Stitch Screens (`projectId: 10753389097724269675`)
| 平台 | 界面名称 | Screen ID | 分辨率 | 用途说明 |
| :--- | :--- | :--- | :--- | :--- |
| Desktop | Q2 Browser - 服务器概览 | `2057928b016c4479afd3890bcc4f8278` | 2560×2048 | 桌面纯净双栏主界面（列表 + 详情 + 玩家榜） |
| Desktop | Q2 Browser - 添加服务器弹窗 | `855dac8cc5c343c4817c0160ce64c93f` | 2560×2048 | 440px 极简居中弹窗（名称 + 地址 + 端口提示） |
| Desktop | Q2 Browser - 偏好设置 | `33886d09069e47a49ab8c9ec6410e47d` | 2560×2048 | 居中单栏设置页（刷新频率、通知、桌面托盘） |
| Mobile | Q2 Browser - 移动端主页 | `8674821e0e7147daad708ec812686079` | 780×1768 | 移动端首页卡片列表、单加号 FAB 与双标签底栏 |
| Mobile | Q2 Browser - 服务器详情 | `12f19865e1174c5a929a6322c5c46c69` | 780×1768 | 移动端详情页（地址复制 + 三项指标 + 玩家列表） |
| Mobile | Q2 Browser - 移动端偏好设置 | `e62e981b32d64112b4c90e1385814811` | 780×1768 | 移动端设置页（仅保留自动刷新与上线通知核心项） |

### 前端编码落地时的微调清单（对齐 `src-tauri/src/lib.rs`）
1. **移除 Stitch 外壳默认装饰**：移动端去掉壳层自带的英文顶栏（`Servers` / `Server Detail` / `Settings`）与右上角账户头像图标，直接以中文导航栏作为顶部安全区起点；移动端首页注意避让右下角悬浮 `+` 按钮与底层卡片的遮挡。
2. **严格只渲染后端真实功能与字段**：
   * 桌面端“启动游戏并连接”、搜索框、状态栏 `MASTER ONLINE / Quake II v3.21` 与移动端详情页的“基础参数（`Timelimit / Fraglimit / v3.20`）”在 `src-tauri/src/lib.rs` 中目前无对应后端数据，实现时应暂不渲染（或后续扩展后端后再接入）。
   * 核心绑定字段严格对齐：`Server{ name, addr }`、`QueryResult{ is_online, ping, error, server_info: { hostname, map_name, max_clients }, players: [{ name, score, ping }] }` 与 `AppSettings{ refresh_interval, disable_notifications, minimize_to_tray, close_to_tray }`。
