# 气球识字大冒险 (Balloon Literacy Adventure)

## 项目概述

面向 3-10 岁儿童的网页端语音识字游戏。彩色气球从屏幕底部向上飘动，气球上显示汉字或英文单词，玩家大声朗读内容，语音识别匹配成功后气球炸开并获得积分。

**目标用户**：3-10 岁儿童及其家长
**核心价值**：游戏化学习汉字和英文单词，支持家长自定义词库巩固课堂所学

---

## 技术栈

| 层级 | 技术选型 | 说明 |
|------|----------|------|
| 框架 | React 19 + TypeScript 5.9 | Vite 7 构建 |
| 游戏渲染 | Canvas 2D | 立体气球、多形状粒子爆炸、多层背景 |
| 语音识别 | 豆包语音大模型 v3 | 火山引擎 ASR，WebSocket 流式，Vite 插件内置代理 |
| 状态管理 | Zustand 5 | gameStore（单人）+ battleStore（对战） |
| 样式 | TailwindCSS 4 | UI 层样式（注意：padding 类在本项目中不生效，用 inline style 替代） |
| 字体 | ZCOOL KuaiLe + Nunito + Noto Sans SC | Google Fonts，Canvas 字体需预加载 |
| 音效 | Web Audio API | 合成音效（howler 已安装但未充分使用） |

---

## 项目结构

```
balloon-literacy/
├── CLAUDE.md                       # 本文件
├── TASKS.md                        # 任务追踪
├── UI_DESIGN_SPEC.md               # UI 设计规范（配色/字体/组件/动效）
├── UI_CONCEPT_PREVIEW.html         # 可交互的 UI 概念预览
├── README.md                       # 项目说明（中文）
├── README_EN.md                    # 项目说明（英文）
├── package.json
├── vite.config.ts                  # Vite 配置 + ASR 代理插件
├── index.html                      # 入口 HTML（含 Google Fonts 预加载）
├── .env                            # 环境变量（不提交，含 ASR 密钥）
├── .env.example                    # 环境变量模板
│
├── server/                         # 🔧 ASR 代理
│   ├── vite-asr-plugin.ts          # Vite 插件：ASR WebSocket 代理（主用）
│   └── index.ts                    # 独立 Express 代理（备用，可删除）
│
└── src/
    ├── main.tsx                    # 入口（含 Canvas 字体预加载）
    ├── App.tsx                     # 根组件，switch 路由 7 个页面
    ├── index.css                   # 全局样式 + CSS 变量 + 动画
    │
    ├── game/                       # 🎮 游戏引擎层（Canvas）
    │   ├── GameEngine.ts           # 单人游戏主循环（含无限模式逃逸重入队）
    │   ├── SplitScreenEngine.ts    # 双人对战分屏引擎
    │   ├── Balloon.ts              # 气球实体（位置、速度、状态）
    │   ├── BalloonRenderer.ts      # 气球绘制（立体：暗部/反光/同色描边，中英文分字体）
    │   ├── ParticleSystem.ts       # 粒子特效（圆/矩形/星形 + 光环 + 闪光）
    │   ├── Background.ts           # 多层背景（远近云朵 + 草地）
    │   ├── BattleJudge.ts          # 对战判定器（抢答窗口 + 独立模式）
    │   └── types.ts                # 游戏引擎类型定义
    │
    ├── speech/                     # 🎤 语音识别层
    │   ├── DoubaoASR.ts            # 豆包 ASR WebSocket 客户端（v3 二进制协议）
    │   ├── AudioRecorder.ts        # 麦克风录音 + PCM 编码 + 降采样
    │   ├── SpeechMatcher.ts        # 匹配逻辑（中文精确+拼音容错，英文相似度+包含匹配）
    │   ├── VoiceprintEngine.ts     # 声纹引擎（MFCC 特征 + 余弦相似度）
    │   ├── DSP.ts                  # 数字信号处理（MFCC 提取、FFT）
    │   └── types.ts                # 语音相关类型
    │
    ├── data/                       # 📚 词库
    │   ├── chinese/
    │   │   ├── level1.ts ~ level3.ts     # 汉字单字（简单→困难）
    │   │   └── phrases1.ts ~ phrases3.ts # 词语成语
    │   ├── english/
    │   │   └── level1.ts ~ level3.ts     # 英文单词
    │   └── index.ts                # 词库加载器 + 自定义词库自动填充逻辑
    │
    ├── store/                      # 📦 状态管理
    │   ├── gameStore.ts            # 单人游戏状态（含自定义词库、无限模式、debug 开关）
    │   └── battleStore.ts          # 对战状态（双人分数、声纹、对战模式）
    │
    ├── components/
    │   ├── screens/                # 页面级组件
    │   │   ├── HomeScreen.tsx      # 主菜单（卡片布局、语言/内容/难度/无限模式选择、自定义词库弹窗）
    │   │   ├── GameScreen.tsx      # 游戏主界面（Canvas + HUD + 连击飘字 + debug 浮层）
    │   │   ├── ResultScreen.tsx    # 结算页（星级评价 + 分数滚动）
    │   │   ├── BattleLobbyScreen.tsx  # 对战大厅（模式/语言/难度选择）
    │   │   ├── VoiceprintScreen.tsx   # 声纹注册
    │   │   ├── BattleScreen.tsx       # 对战游戏
    │   │   └── BattleResultScreen.tsx # 对战结算
    │   └── hud/                    # 游戏内 HUD
    │       ├── ScoreBoard.tsx      # 分数（深色半透明 + Nunito 数字）
    │       ├── LivesDisplay.tsx    # 生命值（♾️ 无限模式支持）
    │       ├── Timer.tsx           # 倒计时
    │       ├── MicStatus.tsx       # 麦克风状态（右下角小圆点）
    │       └── BattleScoreBoard.tsx # 双人对战 HUD
    │
    ├── hooks/
    │   ├── useGameLoop.ts          # Canvas 渲染循环（含 infiniteMode 传递）
    │   ├── useSpeech.ts            # 单人语音识别（增量+全文双重匹配）
    │   ├── useBattleSpeech.ts      # 对战语音识别（声纹分流）
    │   ├── useVoiceprint.ts        # 声纹注册管理
    │   └── useAudio.ts            # 音效
    │
    └── config/
        ├── gameConfig.ts           # 品牌配色 Token + 字体 Token + 气球配置 + 粒子配置
        └── difficultyConfig.ts     # 三档难度参数表
```

---

## 核心游戏模式

### 单人模式

```
[主菜单] → 选择语言 → 选择内容(单字/词语/自定义) → 选择难度 → [可选：无限循环模式]
    ↓
[游戏中]
  - 气球从底部生成，缓缓向上飘动
  - 玩家大声读出气球上的字
  - 语音识别匹配 → 气球炸开（光环+粒子+闪光）→ 得分飘字
  - 气球飘出顶部 → 扣命（无限模式下不扣，词重新入队）
    ↓
[结算] → 星级评价 + 分数 + 正确率 + 鼓励语
```

### 无限循环模式

- 不限生命，不限时间
- 漏读的词重新入队，优先出现
- 适合针对特定词库反复练习

### 自定义词库

- 家长在首页输入自定义词（每行一个）
- 可选「自动补充同难度词」凑够一局的量（简单 15 / 中等 20 / 困难 25）
- 自定义词权重 ×3，优先出现
- 数据持久化到 localStorage

### 双人对战模式

```
[对战大厅] → 选择模式(独立/抢答) → [声纹注册] → [对战游戏] → [对战结算]
```

- **独立模式**：各自打各自的气球，比总分
- **抢答模式**：同一组气球，先读对者得分（300ms 抢答窗口）
- 单麦克风 + MFCC 声纹识别区分说话人

---

## 语音识别架构

```
[浏览器]                    [Vite Dev Server (5173)]         [火山引擎]
  │                              │                              │
  │  ws://localhost:5173/asr-proxy                              │
  ├─────────────────────────────>│  Vite 插件拦截 upgrade       │
  │                              │  添加鉴权 header             │
  │                              ├─────────────────────────────>│
  │                              │  wss://openspeech.bytedance  │
  │   PCM 音频帧（流式）          │                              │
  ├─────────────────────────────>├─────────────────────────────>│
  │                              │                              │
  │   识别结果（增量+全文）        │                              │
  │<─────────────────────────────┤<─────────────────────────────┤
```

### 匹配策略

**中文**：精确包含 → 拼音容错（同音字）→ 多字滑动窗口拼音匹配
**英文**：整句包含 → 精确匹配 → Levenshtein 相似度（短词 ≤4 字母阈值 0.55，长词 0.7）

---

## 视觉设计体系

### 品牌配色

```
品牌橙   #FF8C42  — 主色，贯穿全产品
天空蓝   #5CB8E4  — 辅助色，背景
阳光黄   #FFD93D  — 强调色，得分/奖励
薄荷绿   #6BCB77  — 成功色
珊瑚红   #FF6B6B  — 警告色
对战紫   #7C3AED  — 对战系列页面调性色
```

### 字体

```
标题/中文气球   ZCOOL KuaiLe（站酷快乐体）— 圆润童趣
英文气球       Nunito 800 weight — 清晰易读
正文           Noto Sans SC — 清晰中文
数字/分数      Nunito 900 weight — 醒目
```

### 气球渲染

椭圆主体 → 底部暗部渐变 → 同色细边缘描边 → 左上主高光 → 强反光点 → 同色系文字描边

### 粒子爆炸

60% 圆形 + 25% 矩形碎纸屑（带旋转）+ 15% 星形 + 扩散光环 + 中心白色闪光

### 背景

远景淡云（慢）+ 近景实云（快）+ 底部草地（弧线渐变+高光条纹）

### HUD

深色半透明（`bg-black/30`），融入游戏画面，不用白色卡片风格

---

## 已知问题与技术债

### Tailwind v4 padding 不生效

`px-*`、`py-*`、`pt-*`、`pb-*` 等 padding 工具类 computed 值为 0px。原因未查明。
**临时方案**：所有需要 padding 的容器用 `style={{ padding: '...' }}` 替代。
**影响范围**：HomeScreen、BattleLobbyScreen 的卡片容器。

### 构建问题

`npm run build`（`tsc -b && vite build`）当前有 TS 编译错误：
- 未使用变量/导入（7 处）
- ArrayBuffer 类型在 TS 5.9 下不兼容（4 处）
- 待清理的死代码

### 待清理

- `src/config/asrConfig.ts` — 完全未使用，应删除
- `server/index.ts` — Vite 插件已替代，代码 95% 重复
- `package.json` 的 `dev:server` / `dev:all` 脚本已无必要
- `useSpeech.ts` 和 `useBattleSpeech.ts` 有 80% 重复代码，应提取公共 hook

---

## 启动方式

```bash
# 安装依赖
npm install

# 配置环境变量（ASR 密钥）
cp .env.example .env
# 编辑 .env 填入 VITE_VOLCENGINE_APP_ID 和 VITE_VOLCENGINE_ACCESS_TOKEN

# 启动（前端 + ASR 代理，单命令）
npm run dev
# → http://localhost:5173/
```

---

## 编码规范

- 文件命名：PascalCase（组件/类）、camelCase（hooks/utils）
- Canvas 逻辑与 React 状态严格分离：Canvas 层通过 `useGameLoop` Hook 桥接
- 提交信息格式：`feat|fix|refactor|docs: 简要描述`
- 密钥绝不暴露在前端，ASR 凭证通过 Vite 插件在服务端添加
