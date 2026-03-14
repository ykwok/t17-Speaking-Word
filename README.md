# 🎈 气球识字大冒险 Balloon Literacy Adventure

![React](https://img.shields.io/badge/React-19-61DAFB?logo=react&logoColor=white)
![TypeScript](https://img.shields.io/badge/TypeScript-5.9-3178C6?logo=typescript&logoColor=white)
![Vite](https://img.shields.io/badge/Vite-7-646CFF?logo=vite&logoColor=white)
![TailwindCSS](https://img.shields.io/badge/TailwindCSS-4-06B6D4?logo=tailwindcss&logoColor=white)
![License](https://img.shields.io/badge/License-MIT-green)

一款面向 **3-10 岁儿童** 的网页端识字小游戏。彩色气球从屏幕底部缓缓飘起，气球上显示汉字或英文单词，孩子大声朗读内容，语音识别匹配成功后气球炸开、获得积分！在玩乐中轻松学习汉字和英文。

> 🎤 基于豆包语音大模型 v3 实时流式识别 | 🎮 Canvas 2D 游戏渲染 | 👨‍👩‍👧‍👦 支持双人对战

---

## 📸 截图预览

<!-- TODO: 添加游戏截图 -->
| 主菜单 | 游戏中 | 气球爆炸 | 结算页面 |
|:---:|:---:|:---:|:---:|
| ![主菜单](docs/screenshots/home.png) | ![游戏中](docs/screenshots/gameplay.png) | ![爆炸特效](docs/screenshots/explosion.png) | ![结算](docs/screenshots/result.png) |

---

## ✨ 功能亮点

### 🀄 中文模式
- **汉字单字**：从常见独体字到较难汉字，3 级难度递进
- **词语成语**：常用词语、四字成语，扩展词汇量
- **拼音模糊匹配**：支持同音字容错，多音字任一读音匹配即可

### 🔤 英文模式
- 从简单 CVC 单词（cat, dog）到多音节词，3 级难度
- 采用 Nunito 字体，圆润易读，适合儿童
- 相似度匹配算法应对不同口音

### 📝 自定义词库
- 家长可输入孩子正在学习的特定字词
- 支持从内置词库一键补充
- 灵活适配不同学习进度

### ⚔️ 双人对战模式
- 两名玩家共用一个麦克风
- 声纹识别自动区分发言者
- 抢答制：谁先读对谁得分

### 🎯 无限循环模式
- 没有生命值限制
- 读错/漏过的字词会反复出现
- 直到全部答对为止，确保学习效果

### 🎨 精美视觉
- 暖橙色品牌主色调，温馨活泼
- 站酷快乐体中文字体
- 3D 质感气球（高光、阴影、线绳）
- 多形状粒子爆炸特效（圆形、三角、星形）
- 分层背景：天空渐变 + 飘动云朵 + 草地

---

## 🛠️ 技术栈

| 层级 | 技术 | 说明 |
|:---|:---|:---|
| 前端框架 | React 19 + TypeScript | Vite 7 构建 |
| 游戏渲染 | Canvas 2D | 气球动画、粒子特效、文字渲染 |
| 语音识别 | 豆包语音大模型 v3 | 火山引擎 ASR，WebSocket 流式接入 |
| 状态管理 | Zustand | 轻量级游戏状态管理 |
| 样式 | TailwindCSS v4 | UI 层（菜单、设置等非 Canvas 部分） |
| 音效 | Howler.js | 气球爆炸、正确/错误提示音、背景音乐 |
| 拼音处理 | pinyin-pro | 中文拼音转换与匹配 |
| ASR 代理 | Vite Plugin | 内置代理插件，一条命令启动 |

---

## 🚀 快速开始

### 前置条件

- **Node.js** >= 18
- **npm** >= 9
- **火山引擎账号**：需开通[豆包语音识别服务](https://www.volcengine.com/product/speech-to-text)获取凭证

### 安装与运行

```bash
# 1. 克隆仓库
git clone <repo-url>

# 2. 进入项目目录
cd balloon-literacy

# 3. 安装依赖
npm install

# 4. 配置环境变量
cp .env.example .env
# 编辑 .env，填入火山引擎 ASR 凭证
```

### 环境变量配置

在 `.env` 文件中填入以下内容：

```env
# 火山引擎 - 豆包语音识别
VITE_VOLCENGINE_APP_ID=your_app_id
VITE_VOLCENGINE_ACCESS_TOKEN=your_access_token
```

### 启动开发服务器

```bash
npm run dev
```

一条命令同时启动前端和 ASR 代理服务，访问 `http://localhost:5173` 即可开始游戏。

### 构建生产版本

```bash
npm run build
npm run preview
```

---

## 📁 项目结构

```
balloon-literacy/
├── src/
│   ├── main.tsx                    # 应用入口
│   ├── App.tsx                     # 根组件 + 路由
│   │
│   ├── game/                       # 🎮 Canvas 游戏引擎
│   │   ├── GameEngine.ts           # 游戏主循环 (requestAnimationFrame)
│   │   ├── Balloon.ts              # 气球实体类
│   │   ├── BalloonRenderer.ts      # 气球绘制（3D 质感 + 文字）
│   │   ├── ParticleSystem.ts       # 粒子爆炸特效系统
│   │   ├── Background.ts           # 背景绘制（天空、云朵、草地）
│   │   └── types.ts                # 游戏引擎类型定义
│   │
│   ├── speech/                     # 🎤 语音识别层
│   │   ├── DoubaoASR.ts            # 豆包 ASR WebSocket 客户端
│   │   ├── AudioRecorder.ts        # 麦克风录音 + PCM 编码
│   │   ├── SpeechMatcher.ts        # 识别结果匹配逻辑
│   │   ├── VoiceprintEngine.ts     # 声纹识别引擎（双人模式）
│   │   └── types.ts
│   │
│   ├── components/
│   │   ├── screens/                # 📱 页面级组件
│   │   │   ├── HomeScreen.tsx      # 主菜单
│   │   │   ├── GameScreen.tsx      # 游戏主界面
│   │   │   ├── ResultScreen.tsx    # 结算页面
│   │   │   ├── BattleLobby.tsx     # 对战大厅
│   │   │   ├── VoiceprintScreen.tsx # 声纹采集
│   │   │   ├── BattleScreen.tsx    # 双人对战
│   │   │   └── BattleResultScreen.tsx # 对战结算
│   │   ├── hud/                    # 🎯 游戏内 HUD
│   │   └── common/                 # 通用 UI 组件
│   │
│   ├── data/                       # 📚 词库数据
│   │   ├── chinese/                # 汉字词库（level1-3）
│   │   ├── phrases/                # 词语成语（level1-3）
│   │   └── english/                # 英文词库（level1-3）
│   │
│   ├── store/                      # 📦 Zustand 状态管理
│   ├── hooks/                      # 自定义 Hooks
│   ├── utils/                      # 工具函数
│   └── config/                     # 配置常量
│
├── server/                         # 🔧 Vite ASR 代理插件
├── public/                         # 静态资源（音效、字体、图片）
└── index.html
```

---

## 🎮 游戏模式

### 单人模式

```
主菜单 → 选择语言（中文/英文）→ 选择内容类型 → 选择难度 → 开始游戏
                                                           ↓
                                              气球飘起 → 大声朗读 → 匹配成功 → 爆炸得分
                                                           ↓
                                              生命归零或时间到 → 结算页面
```

#### 难度参数

| 参数 | 简单 | 中等 | 困难 |
|:---|:---:|:---:|:---:|
| 气球生成间隔 | 3000ms | 2000ms | 1200ms |
| 上升速度 | 30px/s | 50px/s | 75px/s |
| 同屏最大气球数 | 4 | 6 | 8 |
| 生命值 | 5 | 3 | 3 |
| 单次得分 | 10 | 20 | 30 |
| 连击加分 | 无 | 1.5x | 2x |
| 限时 | 无限 | 120s | 90s |

### 双人对战模式

1. 在对战大厅创建房间
2. 两名玩家分别进行声纹采集（朗读指定内容）
3. 游戏开始后共享同一屏幕和麦克风
4. 系统通过声纹自动区分发言者
5. 抢先读对获得积分，支持连击加分

### 无限循环模式

- 开启后取消生命值限制
- 漏读或读错的字词会重新进入气球队列
- 适合专项练习薄弱字词

---

## 📝 自定义词库

在主菜单选择"自定义词库"功能：

1. **手动输入**：直接输入孩子需要学习的字词
2. **从内置词库补充**：点击"自动填充"从对应等级词库中随机补充
3. **保存与复用**：自定义词库会保存在本地，下次游戏可直接使用

适合场景：
- 配合学校课文生字表
- 针对孩子的易错字反复练习
- 英语课外单词补充

---

## 🤝 参与贡献

欢迎提交 Issue 和 Pull Request！

1. Fork 本仓库
2. 创建特性分支：`git checkout -b feat/amazing-feature`
3. 提交更改：`git commit -m 'feat: 添加某某功能'`
4. 推送分支：`git push origin feat/amazing-feature`
5. 提交 Pull Request

### 提交信息规范

```
feat: 新功能
fix: 修复问题
refactor: 代码重构
docs: 文档更新
style: 样式调整
perf: 性能优化
```

---

## 📄 许可证

本项目基于 [MIT License](LICENSE) 开源。

---

<p align="center">
  用游戏点亮识字之旅 🎈
</p>
