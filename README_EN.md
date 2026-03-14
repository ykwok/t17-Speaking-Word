# 🎈 Balloon Literacy Adventure

![React](https://img.shields.io/badge/React-19-61DAFB?logo=react&logoColor=white)
![TypeScript](https://img.shields.io/badge/TypeScript-5.9-3178C6?logo=typescript&logoColor=white)
![Vite](https://img.shields.io/badge/Vite-7-646CFF?logo=vite&logoColor=white)
![TailwindCSS](https://img.shields.io/badge/TailwindCSS-4-06B6D4?logo=tailwindcss&logoColor=white)
![License](https://img.shields.io/badge/License-MIT-green)

A web-based literacy game for **children aged 3-10**. Colorful balloons float up from the bottom of the screen, each displaying a Chinese character or English word. Children read the content aloud, and when the speech recognition matches correctly, the balloon pops with beautiful particle effects and the player earns points! Learning to read has never been this fun.

> 🎤 Real-time speech recognition powered by Doubao ASR v3 | 🎮 Canvas 2D game rendering | 👨‍👩‍👧‍👦 2-player battle mode

---

## 📸 Screenshots

<!-- TODO: Add game screenshots -->
| Home Menu | Gameplay | Balloon Pop | Results |
|:---:|:---:|:---:|:---:|
| ![Home](docs/screenshots/home.png) | ![Gameplay](docs/screenshots/gameplay.png) | ![Explosion](docs/screenshots/explosion.png) | ![Results](docs/screenshots/result.png) |

---

## ✨ Features

### 🀄 Chinese Mode
- **Single Characters**: From common simple characters to advanced ones, across 3 difficulty levels
- **Phrases & Idioms**: Common phrases and four-character idioms to expand vocabulary
- **Pinyin Fuzzy Matching**: Tolerates homophones; any valid pronunciation of polyphonic characters counts

### 🔤 English Mode
- From simple CVC words (cat, dog) to multi-syllable words, across 3 difficulty levels
- Child-friendly Nunito font for readability
- Similarity matching algorithm to handle different accents

### 📝 Custom Word Lists
- Parents can input specific words their child is currently learning
- One-click auto-fill from built-in word banks
- Adapts flexibly to different learning stages

### ⚔️ 2-Player Battle Mode
- Two players share a single microphone
- Voiceprint recognition automatically distinguishes speakers
- Race to read correctly — first one to match scores the point

### 🎯 Infinite Loop Mode
- No lives limit
- Missed or incorrectly read words reappear in the balloon queue
- Keeps going until every word is read correctly — ensures thorough learning

### 🎨 Beautiful Visuals
- Warm orange brand palette, friendly and inviting
- ZCOOL KuaiLe font for Chinese characters
- 3D-style balloons with highlights, shadows, and strings
- Multi-shape particle explosions (circles, triangles, stars)
- Layered background: sky gradient + drifting clouds + grass

---

## 🛠️ Tech Stack

| Layer | Technology | Description |
|:---|:---|:---|
| Frontend | React 19 + TypeScript | Built with Vite 7 |
| Game Rendering | Canvas 2D | Balloon animations, particle effects, text rendering |
| Speech Recognition | Doubao ASR v3 | Volcengine real-time streaming ASR via WebSocket |
| State Management | Zustand | Lightweight game state |
| Styling | TailwindCSS v4 | UI layer (menus, settings, non-Canvas elements) |
| Audio | Howler.js | Pop effects, correct/wrong sounds, background music |
| Pinyin Processing | pinyin-pro | Chinese pinyin conversion and matching |
| ASR Proxy | Vite Plugin | Built-in proxy plugin, single command startup |

---

## 🚀 Getting Started

### Prerequisites

- **Node.js** >= 18
- **npm** >= 9
- **Volcengine Account**: You need to activate the [Doubao Speech Recognition service](https://www.volcengine.com/product/speech-to-text) to obtain credentials

### Installation

```bash
# 1. Clone the repository
git clone <repo-url>

# 2. Navigate to the project directory
cd balloon-literacy

# 3. Install dependencies
npm install

# 4. Configure environment variables
cp .env.example .env
# Edit .env and fill in your Volcengine ASR credentials
```

### Environment Variables

Add the following to your `.env` file:

```env
# Volcengine - Doubao ASR
VITE_VOLCENGINE_APP_ID=your_app_id
VITE_VOLCENGINE_ACCESS_TOKEN=your_access_token
```

### Start Development Server

```bash
npm run dev
```

This single command starts both the frontend and the ASR proxy. Visit `http://localhost:5173` to play.

### Production Build

```bash
npm run build
npm run preview
```

---

## 📁 Project Structure

```
balloon-literacy/
├── src/
│   ├── main.tsx                    # App entry point
│   ├── App.tsx                     # Root component + routing
│   │
│   ├── game/                       # 🎮 Canvas game engine
│   │   ├── GameEngine.ts           # Main game loop (requestAnimationFrame)
│   │   ├── Balloon.ts              # Balloon entity class
│   │   ├── BalloonRenderer.ts      # Balloon rendering (3D style + text)
│   │   ├── ParticleSystem.ts       # Particle explosion system
│   │   ├── Background.ts           # Background (sky, clouds, grass)
│   │   └── types.ts                # Game engine type definitions
│   │
│   ├── speech/                     # 🎤 Speech recognition layer
│   │   ├── DoubaoASR.ts            # Doubao ASR WebSocket client
│   │   ├── AudioRecorder.ts        # Microphone recording + PCM encoding
│   │   ├── SpeechMatcher.ts        # Recognition result matching logic
│   │   ├── VoiceprintEngine.ts     # Voiceprint recognition (battle mode)
│   │   └── types.ts
│   │
│   ├── components/
│   │   ├── screens/                # 📱 Page-level components
│   │   │   ├── HomeScreen.tsx      # Main menu
│   │   │   ├── GameScreen.tsx      # Game interface
│   │   │   ├── ResultScreen.tsx    # Score summary
│   │   │   ├── BattleLobby.tsx     # Battle lobby
│   │   │   ├── VoiceprintScreen.tsx # Voiceprint enrollment
│   │   │   ├── BattleScreen.tsx    # 2-player battle
│   │   │   └── BattleResultScreen.tsx # Battle results
│   │   ├── hud/                    # 🎯 In-game HUD overlays
│   │   └── common/                 # Shared UI components
│   │
│   ├── data/                       # 📚 Word bank data
│   │   ├── chinese/                # Chinese characters (level 1-3)
│   │   ├── phrases/                # Phrases & idioms (level 1-3)
│   │   └── english/                # English words (level 1-3)
│   │
│   ├── store/                      # 📦 Zustand state management
│   ├── hooks/                      # Custom React hooks
│   ├── utils/                      # Utility functions
│   └── config/                     # Configuration constants
│
├── server/                         # 🔧 Vite ASR proxy plugin
├── public/                         # Static assets (sounds, fonts, images)
└── index.html
```

---

## 🎮 Game Modes

### Single Player

```
Home Menu → Choose Language (Chinese/English) → Choose Content Type → Choose Difficulty → Start
                                                                                         ↓
                                                      Balloons float up → Read aloud → Match → Pop & Score
                                                                                         ↓
                                                              Lives depleted or time's up → Results screen
```

#### Difficulty Parameters

| Parameter | Easy | Medium | Hard |
|:---|:---:|:---:|:---:|
| Balloon spawn interval | 3000ms | 2000ms | 1200ms |
| Rise speed | 30px/s | 50px/s | 75px/s |
| Max on-screen balloons | 4 | 6 | 8 |
| Lives | 5 | 3 | 3 |
| Points per pop | 10 | 20 | 30 |
| Combo multiplier | None | 1.5x | 2x |
| Time limit | Unlimited | 120s | 90s |

### 2-Player Battle Mode

1. Create a room in the Battle Lobby
2. Both players enroll their voiceprints (read designated content)
3. Game starts with a shared screen and microphone
4. The system distinguishes speakers via voiceprint recognition
5. First to read correctly scores the point, with combo bonuses

### Infinite Loop Mode

- Enable to remove the lives limit
- Missed or incorrect words re-enter the balloon queue
- Perfect for focused practice on weak spots

---

## 📝 Custom Word Lists

Access the "Custom Word List" feature from the home menu:

1. **Manual Input**: Type in specific words your child needs to practice
2. **Auto-Fill from Built-in Banks**: Click "Auto Fill" to randomly add words from the corresponding difficulty level
3. **Save & Reuse**: Custom word lists are saved locally for future sessions

Ideal for:
- Matching school textbook vocabulary lists
- Repetitive practice of frequently missed characters
- Supplementing English vocabulary from class

---

## 🤝 Contributing

Issues and Pull Requests are welcome!

1. Fork the repository
2. Create a feature branch: `git checkout -b feat/amazing-feature`
3. Commit your changes: `git commit -m 'feat: add amazing feature'`
4. Push to the branch: `git push origin feat/amazing-feature`
5. Open a Pull Request

### Commit Message Convention

```
feat: new feature
fix: bug fix
refactor: code refactoring
docs: documentation update
style: styling changes
perf: performance improvement
```

---

## 📄 License

This project is licensed under the [MIT License](LICENSE).

---

<p align="center">
  Light up the journey to literacy through play 🎈
</p>
