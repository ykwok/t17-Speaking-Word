# 气球识字大冒险 (Balloon Literacy Adventure)

## 项目概述

一款面向儿童的网页端识字小游戏。彩色气球从屏幕底部向上飘动，气球上显示汉字或英文单词，玩家通过语音朗读内容，识别正确后气球炸开并获得积分。

**目标用户**：3-10 岁儿童及其家长
**核心价值**：通过游戏化的方式让孩子在玩中学习汉字和英文单词

---

## 技术栈

| 层级 | 技术选型 | 说明 |
|------|----------|------|
| 框架 | React 18 + TypeScript | Vite 构建 |
| 游戏渲染 | Canvas 2D | 气球动画、粒子爆炸特效、文字渲染 |
| 语音识别 | 豆包语音流式识别大模型 2.0 | 火山引擎 Volcengine ASR，WebSocket 流式接入 |
| 状态管理 | Zustand | 轻量级，适合游戏状态 |
| 样式 | TailwindCSS | 用于 UI 层（菜单、设置面板等非 Canvas 部分） |
| 音效 | Howler.js | 气球爆炸音效、背景音乐、正确/错误提示音 |
| 部署 | Vercel / Cloudflare Pages | 静态部署，语音 API 走后端代理 |

---

## 项目结构

```
balloon-literacy/
├── CLAUDE.md                    # 本文件 - 项目规格说明
├── TASKS.md                     # 任务追踪
├── package.json
├── tsconfig.json
├── vite.config.ts
├── tailwind.config.js
├── index.html
├── public/
│   ├── fonts/                   # 中文字体（可选自定义）
│   ├── sounds/                  # 音效资源
│   │   ├── pop.mp3              # 气球爆炸
│   │   ├── correct.mp3          # 答对提示
│   │   ├── wrong.mp3            # 答错提示
│   │   └── bgm.mp3              # 背景音乐
│   └── images/                  # 静态图片资源
├── src/
│   ├── main.tsx                 # 入口
│   ├── App.tsx                  # 根组件 + 路由
│   │
│   ├── game/                    # 🎮 游戏引擎层（Canvas）
│   │   ├── GameEngine.ts        # 游戏主循环（requestAnimationFrame）
│   │   ├── Balloon.ts           # 气球实体类
│   │   ├── BalloonRenderer.ts   # 气球绘制（含文字）
│   │   ├── ParticleSystem.ts    # 爆炸粒子特效
│   │   ├── Background.ts        # 背景绘制（天空渐变、云朵等）
│   │   └── types.ts             # 游戏引擎相关类型
│   │
│   ├── speech/                  # 🎤 语音识别层
│   │   ├── DoubaoASR.ts         # 豆包 ASR WebSocket 客户端
│   │   ├── AudioRecorder.ts     # 麦克风录音 + PCM 编码
│   │   ├── SpeechMatcher.ts     # 识别结果与目标文字匹配逻辑
│   │   └── types.ts             # 语音相关类型
│   │
│   ├── data/                    # 📚 词库数据
│   │   ├── chinese/             # 汉字词库
│   │   │   ├── level1.ts        # 简单：常见独体字（大、小、人、口…）
│   │   │   ├── level2.ts        # 中等：常用合体字 + 简单词语
│   │   │   └── level3.ts        # 困难：较难汉字 + 成语
│   │   ├── english/             # 英文词库
│   │   │   ├── level1.ts        # 简单：CVC 单词（cat, dog, run…）
│   │   │   ├── level2.ts        # 中等：常见单词（apple, happy…）
│   │   │   └── level3.ts        # 困难：多音节词
│   │   └── index.ts             # 词库加载器
│   │
│   ├── store/                   # 📦 状态管理
│   │   ├── gameStore.ts         # 游戏状态（分数、生命、当前关卡…）
│   │   ├── settingsStore.ts     # 设置状态（模式、难度、音量…）
│   │   └── types.ts
│   │
│   ├── components/              # 🖼️ React UI 组件
│   │   ├── screens/             # 页面级组件
│   │   │   ├── HomeScreen.tsx   # 主菜单
│   │   │   ├── GameScreen.tsx   # 游戏主界面（Canvas 容器 + HUD）
│   │   │   ├── ResultScreen.tsx # 结算页面
│   │   │   └── SettingsScreen.tsx # 设置页面
│   │   ├── hud/                 # 游戏内 HUD 叠加层
│   │   │   ├── ScoreBoard.tsx   # 实时分数
│   │   │   ├── Timer.tsx        # 倒计时
│   │   │   ├── LivesDisplay.tsx # 生命值
│   │   │   └── MicStatus.tsx    # 麦克风状态指示
│   │   └── common/              # 通用 UI
│   │       ├── Button.tsx
│   │       └── Modal.tsx
│   │
│   ├── hooks/                   # 自定义 Hooks
│   │   ├── useGameLoop.ts       # Canvas 渲染循环管理
│   │   ├── useSpeech.ts         # 语音识别 Hook
│   │   └── useAudio.ts          # 音效管理 Hook
│   │
│   ├── utils/                   # 工具函数
│   │   ├── canvas.ts            # Canvas 辅助（DPI 适配、坐标转换）
│   │   ├── collision.ts         # 碰撞检测（点击气球）
│   │   └── scoring.ts           # 积分计算逻辑
│   │
│   └── config/                  # 配置常量
│       ├── gameConfig.ts        # 游戏参数（气球速度、生成频率…）
│       ├── difficultyConfig.ts  # 难度参数表
│       └── asrConfig.ts         # 豆包 ASR 配置

├── server/                      # 🔧 轻量后端（ASR Token 代理）
│   ├── index.ts                 # Express 入口
│   └── asr-proxy.ts             # 豆包 ASR WebSocket 代理 / Token 签发
```

---

## 核心游戏机制

### 游戏流程

```
[主菜单] → 选择模式(汉字/英文) → 选择难度(简单/中等/困难) → [游戏开始]
    ↓
[游戏进行中]
  - 气球从底部生成，缓缓向上飘动
  - 玩家看到气球上的字，大声读出来
  - 语音识别匹配成功 → 气球炸开 → 得分 + 音效
  - 语音识别匹配失败 → 气球继续飘
  - 气球飘出屏幕顶部 → 失去 1 条生命
    ↓
[游戏结束条件]
  - 生命值归零 → 显示结算
  - 或：限时模式，时间到 → 显示结算
    ↓
[结算页面] → 显示分数、正确率、鼓励语 → 再来一局 / 返回主菜单
```

### 气球行为

```typescript
interface BalloonConfig {
  // 生成
  spawnInterval: number;       // 生成间隔（ms），根据难度递减
  maxBalloons: number;         // 同屏最大气球数
  
  // 运动
  baseSpeed: number;           // 基础上升速度（px/s）
  speedVariation: number;      // 速度随机偏差范围
  horizontalDrift: number;     // 水平漂移幅度（正弦运动）
  driftFrequency: number;      // 漂移频率
  
  // 外观
  minRadius: number;           // 气球最小半径
  maxRadius: number;           // 气球最大半径
  colors: string[];            // 可用颜色池
  
  // 文字
  fontSize: number;            // 气球上文字大小
  fontFamily: string;          // 字体
}
```

### 难度参数表

| 参数 | 简单 | 中等 | 困难 |
|------|------|------|------|
| 气球生成间隔 | 3000ms | 2000ms | 1200ms |
| 上升速度 | 30px/s | 50px/s | 75px/s |
| 同屏最大气球数 | 4 | 6 | 8 |
| 气球大小 | 大 (70px) | 中 (55px) | 小 (45px) |
| 词库范围 | level1 | level1+2 | level1+2+3 |
| 生命值 | 5 | 3 | 3 |
| 单次得分 | 10 | 20 | 30 |
| 连击加分 | 无 | 1.5x | 2x |
| 限时 | 无限 | 120s | 90s |

### 积分系统

```typescript
interface ScoringRule {
  baseScore: number;           // 基础分：难度决定
  comboMultiplier: number;     // 连击倍率：连续答对递增
  speedBonus: number;          // 速度加分：气球越快答对加分越多
  perfectBonus: number;        // 一次识别即答对的额外奖励
}

// 分数计算公式
// finalScore = baseScore × comboMultiplier + speedBonus + perfectBonus
```

---

## 语音识别接入 - 豆包 ASR

### 接入架构

```
[浏览器]                          [后端代理]              [火山引擎]
  │                                  │                       │
  │ 1. 请求 ASR Token               │                       │
  ├─────────────────────────────────>│                       │
  │                                  │ 2. 签发 Token         │
  │                                  ├──────────────────────>│
  │        3. 返回 Token + WS URL    │                       │
  │<─────────────────────────────────┤                       │
  │                                  │                       │
  │ 4. WebSocket 连接（流式）         │                       │
  ├──────────────────────────────────────────────────────────>│
  │                                  │                       │
  │ 5. 发送 PCM 音频帧               │                       │
  ├──────────────────────────────────────────────────────────>│
  │                                  │                       │
  │        6. 返回识别中间/最终结果    │                       │
  │<──────────────────────────────────────────────────────────┤
```

### 语音识别状态机

```
[IDLE] ─── 按下麦克风 ──→ [LISTENING]
                              │
                         语音数据流式发送
                              │
                 ┌────── 识别返回结果 ──────┐
                 │                          │
            [MATCHING]                 [PARTIAL]
           匹配成功/失败            继续等待最终结果
                 │                          │
            [RESULT]                   回到 LISTENING
          显示结果动画
                 │
           回到 [IDLE]
```

### 匹配规则

```typescript
// SpeechMatcher.ts 核心逻辑

interface MatchConfig {
  mode: 'chinese' | 'english';
  
  // 中文模式
  chineseMatchRules: {
    // 精确匹配：识别文字 === 目标汉字
    exactMatch: boolean;
    // 拼音匹配：识别拼音 === 目标拼音（容错同音字）
    pinyinFuzzyMatch: boolean;
    // 多音字处理：任一读音匹配即可
    polyphone: boolean;
  };
  
  // 英文模式
  englishMatchRules: {
    // 精确匹配：忽略大小写
    caseInsensitive: boolean;
    // 相似度阈值（应对口音）：0-1
    similarityThreshold: number;
  };
}
```

---

## 视觉设计规格

### Canvas 分层

```
Layer 0: 背景层 - 天空渐变 + 缓动云朵
Layer 1: 气球层 - 所有活跃气球
Layer 2: 粒子层 - 爆炸特效
Layer 3: UI 层  - 由 React DOM 覆盖（HUD、分数、按钮等）
```

### 气球视觉

- **形状**：椭圆体 + 底部三角 + 线绳，光泽高光（左上白色半透明弧形）
- **颜色池**：红 #FF6B6B、蓝 #4ECDC4、黄 #FFE66D、紫 #A78BFA、绿 #6BCB77、粉 #FF8FA3
- **文字**：白色描边 + 深色填充，保证在任何颜色气球上可读
- **动画**：
  - 上升：匀速 + 轻微正弦水平漂移
  - 摇摆：气球轻微左右旋转（±5°）
  - 爆炸：径向粒子飞散 + 缩放消失 + 碎片飘落

### 爆炸粒子特效

```typescript
interface ParticleConfig {
  count: number;            // 粒子数量：20-30
  speed: number;            // 初始速度
  gravity: number;          // 重力
  lifetime: number;         // 存活时间 ms
  colors: string[];         // 继承气球颜色 + 白色碎片
  shapes: ('circle' | 'triangle' | 'star')[];
  fadeOut: boolean;         // 渐隐
  scaleDown: boolean;       // 缩小消失
}
```

---

## 词库数据格式

### 汉字词库

```typescript
interface ChineseWord {
  id: string;
  character: string;        // 汉字："大"
  pinyin: string[];         // 拼音（含多音字）：["dà"]
  meaning: string;          // 释义（结算页展示）："big, large"
  strokeCount: number;      // 笔画数（可用于排序/难度）
  level: 1 | 2 | 3;        // 难度等级
  tags?: string[];          // 标签：["基础字", "人教版一年级"]
}
```

### 英文词库

```typescript
interface EnglishWord {
  id: string;
  word: string;             // 单词："apple"
  phonetic: string;         // 音标："/ˈæp.əl/"
  meaning: string;          // 中文释义："苹果"
  syllables: number;        // 音节数
  level: 1 | 2 | 3;
  tags?: string[];          // ["水果", "CVC"]
}
```

---

## 扩展性预留

### 对战模式（Phase 2）

当前架构在以下位置预留扩展点：

1. **gameStore.ts**：预留 `players: Player[]` 数组，当前默认单人
2. **GameEngine.ts**：`update()` 循环中预留多玩家输入处理
3. **ScoreBoard.tsx**：可切换单人/双人显示
4. **后端**：预留 WebSocket 房间机制用于在线对战

```typescript
// 预留的对战接口（Phase 2 实现）
interface MultiplayerConfig {
  mode: 'local-split' | 'online';
  maxPlayers: 2;
  turnBased: boolean;        // false = 实时抢答
  sharedBalloons: boolean;   // true = 看到同一组气球
}
```

### 其他扩展方向

- **自定义词库**：家长可上传自己的汉字/单词列表
- **学习报告**：记录每次游戏的正确率、易错字
- **成就系统**：连续答对 N 个、总分达到 X 等
- **主题皮肤**：海洋、太空、森林等不同背景主题

---

## 开发阶段规划

### Phase 0 - 脚手架 (Day 1)
- [ ] Vite + React + TS 项目初始化
- [ ] TailwindCSS 配置
- [ ] 目录结构创建
- [ ] Canvas 基础渲染验证

### Phase 1 - 核心游戏循环 (Day 2-3)
- [ ] GameEngine 主循环
- [ ] 气球生成、上升、出屏检测
- [ ] Canvas 气球绘制（含文字）
- [ ] 气球爆炸粒子特效
- [ ] 点击气球测试（临时，后面换语音）

### Phase 2 - 语音识别集成 (Day 4-5)
- [ ] 后端 ASR Token 代理
- [ ] 豆包 ASR WebSocket 客户端
- [ ] 麦克风录音 + PCM 编码
- [ ] 语音识别结果匹配逻辑
- [ ] 中文拼音模糊匹配
- [ ] 英文相似度匹配

### Phase 3 - 游戏完整度 (Day 6-7)
- [ ] 主菜单 + 设置页面
- [ ] 难度系统
- [ ] 积分 + 连击系统
- [ ] 结算页面
- [ ] 音效集成
- [ ] 生命值系统

### Phase 4 - 打磨上线 (Day 8-10)
- [ ] 移动端触控适配
- [ ] 词库丰富化
- [ ] 视觉打磨（背景、动画细节）
- [ ] 性能优化（Canvas 离屏渲染、对象池）
- [ ] 部署

---

## 编码规范

- 文件命名：PascalCase（组件/类）、camelCase（hooks/utils）
- 类型优先：所有函数参数和返回值必须有 TypeScript 类型
- Canvas 逻辑与 React 状态严格分离：Canvas 层通过 `useGameLoop` Hook 桥接
- 游戏实体使用对象池模式，避免 GC 抖动
- 每个模块写清楚 JSDoc 注释
- 提交信息格式：`feat|fix|refactor|docs: 简要描述`

---

## 环境变量

```env
# 火山引擎 - 豆包 ASR
VITE_VOLCENGINE_APP_ID=your_app_id
VITE_VOLCENGINE_ACCESS_TOKEN=your_token

# 后端代理
VITE_API_BASE_URL=http://localhost:3001
```

---

## 关键约束与注意事项

1. **语音权限**：首次使用需用户授权麦克风，必须在用户交互（点击）后触发
2. **移动端兼容**：iOS Safari 对 WebSocket + AudioContext 有限制，需特殊处理
3. **中文字体**：Canvas 绘制中文需确保字体已加载，使用 `FontFace` API 预加载
4. **DPI 适配**：Canvas 需处理 `devicePixelRatio`，避免模糊
5. **内存管理**：气球和粒子使用对象池，避免频繁 GC
6. **ASR 安全**：AppKey/Secret 绝不能暴露在前端，必须走后端代理签发 Token
