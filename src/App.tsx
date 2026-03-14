import { useGameStore } from './store/gameStore'
import HomeScreen from './components/screens/HomeScreen'
import GameScreen from './components/screens/GameScreen'
import ResultScreen from './components/screens/ResultScreen'
import BattleLobbyScreen from './components/screens/BattleLobbyScreen'
import VoiceprintScreen from './components/screens/VoiceprintScreen'
import BattleScreen from './components/screens/BattleScreen'
import BattleResultScreen from './components/screens/BattleResultScreen'

function App() {
  const screen = useGameStore((s) => s.screen)

  switch (screen) {
    case 'home':
      return <HomeScreen />
    case 'game':
      return <GameScreen />
    case 'result':
      return <ResultScreen />
    case 'battle-lobby':
      return <BattleLobbyScreen />
    case 'voiceprint':
      return <VoiceprintScreen />
    case 'battle':
      return <BattleScreen />
    case 'battle-result':
      return <BattleResultScreen />
  }
}

export default App
