# TASKS.md - 气球识字大冒险

## 当前迭代：Phase 0 - 脚手架搭建

### TODO
- [ ] `npm create vite@latest balloon-literacy -- --template react-ts`
- [ ] 安装依赖：zustand, howler, tailwindcss
- [ ] 创建完整目录结构（按 CLAUDE.md 定义）
- [ ] Canvas 基础验证：画一个气球 + 上升动画
- [ ] 配置 ESLint + Prettier
- [ ] 创建 gameConfig.ts 和 difficultyConfig.ts 常量文件

### IN PROGRESS

### DONE

---

## Backlog

### Phase 1 - 核心游戏循环
- [ ] GameEngine.ts 主循环 (requestAnimationFrame)
- [ ] Balloon.ts 实体类（位置、速度、状态）
- [ ] BalloonRenderer.ts 绘制（椭圆 + 高光 + 文字 + 线绳）
- [ ] 气球生成器（定时生成、随机位置/颜色/词汇）
- [ ] 气球出屏检测 + 生命值扣减
- [ ] ParticleSystem.ts 爆炸特效
- [ ] Background.ts 天空渐变 + 云朵
- [ ] 临时：点击气球触发爆炸（用于视觉调试）

### Phase 2 - 语音识别
- [ ] server/asr-proxy.ts 豆包 Token 签发代理
- [ ] AudioRecorder.ts 麦克风采集 + PCM 编码
- [ ] DoubaoASR.ts WebSocket 流式客户端
- [ ] SpeechMatcher.ts 匹配逻辑
- [ ] 中文：精确匹配 + 拼音容错
- [ ] 英文：忽略大小写 + 相似度阈值
- [ ] useSpeech.ts Hook 封装
- [ ] MicStatus.tsx 麦克风状态 UI

### Phase 3 - 游戏完整度
- [ ] HomeScreen.tsx 主菜单
- [ ] SettingsScreen.tsx 设置页
- [ ] ResultScreen.tsx 结算页
- [ ] 积分系统 + 连击倍率
- [ ] 难度系统（简单/中等/困难参数切换）
- [ ] 音效集成（Howler.js）
- [ ] 词库数据填充（中文 Level 1-3 / 英文 Level 1-3）

### Phase 4 - 打磨
- [ ] 移动端触控 + 响应式
- [ ] iOS Safari 兼容处理
- [ ] Canvas DPI 适配
- [ ] 对象池优化
- [ ] 离屏渲染优化
- [ ] 部署脚本
