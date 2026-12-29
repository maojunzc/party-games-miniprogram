# Sega 街机设计系统 · 在派对玩咖中的落地说明

- 来源：[bergside/awesome-design-skills](https://github.com/bergside/awesome-design-skills) → `skills/sega/`
- 原始文件：同目录 `SKILL.md`、`DESIGN.md`（MIT，author: typeui.sh）
- 核对日期：2026-12-29

## 为什么选 Sega

项目是聚会游戏小程序：像素角色、卡牌、翻牌、抢答、积分。Sega skill 的定位是「playful, arcade-inspired interface for games」，核心特征为紫黄高对比、像素感标题、硬边卡片、彩虹描边与可按压的实心偏移胶囊按钮，和「派对玩咖」的气质直接对应。其他候选里 Pacman 偏街机迷宫、Tetris 偏方块拼搭、Neobrutalism 偏工具产品，都不如 Sega 贴合多人聚会游戏。

## 从 Skill 继承的规则

| Skill 规则 | 项目落地 |
|---|---|
| 紫黄高对比配色（primary #4502FF / secondary #FFDA14） | 主按钮使用紫色渐变 + 深紫偏移块；徽标、手牌、强调文字使用明黄；辅助色沿用项目原有的热粉 #FF4D8D 与薄荷绿 #3DDC97 表示危险 / 成功 |
| 硬边、0px 风格卡片 | 卡片圆角统一降到 10–14rpx，输入框、头像框、卡牌使用 8–10rpx；去掉大圆角与柔光阴影 |
| 街机柜彩虹描边（cabinet trim） | 大厅头图、玩法卡、对局面板、身份卡、结算面板、账号头图使用「黄 → 粉 → 紫」三层嵌套描边 |
| 可按压的厚实胶囊按钮 | 全局 `.btn` 使用 2rpx 深色描边 + 8rpx 实心偏移块；添加 `hover-class="btn-pressed"`，按下时下沉 6rpx、阴影收缩到 2rpx |
| 像素感字体层级 | 小程序不额外打包 VT323 字体（中文字符集与包体上限不匹配）；中文使用系统黑体 900，数字（积分、剩余候选、序号）使用 `Courier New` 等宽字体，标签与说明使用较小字号并加大字距 |
| 暗色 surface | Skill 原稿为白底；为保持「派对玩咖」夜场聚会场景，Surface 改为深紫网格底（#0E0824 / #1B1242 / #281A62），描边与按钮仍使用 Sega 的紫黄体系 |
| 4/8/12/16/24/32 间距节奏 | 页面边距 28/32rpx，卡片内 24/28rpx，元素间 8/12/16/20rpx；按钮最小高度 92rpx，主操作 98–104rpx |

## 核心 Tokens

```css
--color-primary: #4502ff;
--color-primary-light: #7c58ff;
--color-primary-deep: #20007a;
--color-secondary: #ffda14;
--color-secondary-deep: #8a6600;
--color-accent: #ff4d8d;
--color-success: #3ddc97;
--color-bg: #0e0824;
--color-surface: #1b1242;
--color-surface-2: #281a62;
--color-text: #fff9ef;
--color-muted: #b9b0d8;
```

## 可访问性

- 正文与背景对比度按 WCAG AA 控制：`#FFF9EF` on `#1B1242` / `#0E0824` 远高于 4.5:1；黄色 `#FFDA14` 只用于大标题、数字、标签和深色文字背景。
- 主要按钮最小高度 92–104rpx（≥44px），点击区域充足。
- 禁止只靠颜色传达状态：牌面「可排除」同时有边框、角标与文字；出局牌同时有划线、透明度与颜色变化。
- 动效克制：仅保留大厅头图浮动、AI 等待点、按钮按压；`prefers-reduced-motion` 用户系统级减弱动效时，微信 WebView 会遵循系统设置。

## 组件约定

- 卡片：`.card-base` 或带彩虹描边的专用容器；不要在彩虹描边容器内再套大量圆角，以免描边被裁切。
- 按钮：主操作 `.btn-primary`（页面上最多 1 个）；次操作 `.btn-ghost`；确认 / 高亮 `.btn-yellow`；成功 / 翻牌辅助 `.btn-mint`；禁用时加 `.btn-disabled`。
- 标签：`.pill` 为方角小标签；`.pill-yellow` / `.pill-mint` / `.pill-coral` 用于状态。
- 弹层：底部 sheet 固定为黄描边 + 紫色外沿；关闭按钮为黄色方块。
- 头像：统一使用 10×10 像素半身像组件 `components/pixel-face`；旧的 Canvas 3D 组件不再出现在页面上。

## 禁止项

- 不新增超过 20rpx 的大圆角卡片或柔和紫色光晕阴影。
- 不在黄色背景上放白色小字；不在紫色按钮上放黄色小字。
- 不为装饰增加无意义动画；不使用 Skill 原稿里的「Quarter Press」「Book a bench」等无关文案与品牌名。
- 不引入 Sega 官方商标、角色或受版权保护的素材；只使用设计原则与项目原创内容。

## QA 清单

- [x] 所有页面使用同一套颜色 token 与按钮按压态（全局 app.wxss + 页面样式）。
- [x] 主操作按钮有 `hover-class="btn-pressed"`，按下有位移反馈。
- [x] 关键面板有彩虹描边，且在页面左右留出 8–12rpx 空间不被裁切。
- [x] 黄色背景只用深色文字，紫色 / 深色背景只用白色或浅色文字。
- [x] 所有手势控件逻辑未改动，19 个逻辑测试、14 个页面静态校验、9 项页面冒烟测试通过。
- [x] README 已记录设计系统来源与版本更新。
