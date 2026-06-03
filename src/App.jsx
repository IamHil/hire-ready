import React, { useState } from 'react'
import SetupScreen from './components/SetupScreen'
import InterviewScreen from './components/InterviewScreen'
import ScoreScreen from './components/ScoreScreen'

const SCREENS = ['setup', 'interview', 'score']

export default function App() {
  const [screen, setScreen] = useState('setup')
  const [config, setConfig] = useState(null)
  const [history, setHistory] = useState([])

  async function handleStart(cfg) {
    setConfig(cfg)
    setScreen('interview')
  }

  function handleComplete(hist) {
    setHistory(hist)
    setScreen('score')
  }

  function handleRestart() {
    setConfig(null)
    setHistory([])
    setScreen('setup')
  }

  const step = SCREENS.indexOf(screen)

  return (
    <div className="min-h-screen grid-bg">
      {/* Top nav */}
      <header className="border-b border-white/05 px-6 py-4">
        <div className="max-w-3xl mx-auto flex items-center justify-between">
          <div className="flex items-center gap-2.5">
            <div className="w-7 h-7 rounded-lg bg-blue-500/20 border border-blue-500/30 flex items-center justify-center">
              <span className="text-blue-400 text-xs font-mono font-bold">AI</span>
            </div>
            <span className="font-display text-white text-base">Pitch Coach</span>
          </div>

          {/* Stepper */}
          <div className="hidden md:flex items-center gap-2 text-xs">
            {['Setup', 'Interview', 'Results'].map((label, i) => (
              <React.Fragment key={label}>
                <div className={`flex items-center gap-1.5 ${i === step ? 'text-blue-400' : i < step ? 'text-green-400' : 'text-white/20'}`}>
                  <div className={`w-5 h-5 rounded-full flex items-center justify-center text-xs border ${
                    i < step ? 'bg-green-500/20 border-green-500/30' :
                    i === step ? 'bg-blue-500/20 border-blue-500/30' :
                    'border-white/10'
                  }`}>
                    {i < step ? '✓' : i + 1}
                  </div>
                  {label}
                </div>
                {i < 2 && <div className="w-8 h-px bg-white/10" />}
              </React.Fragment>
            ))}
          </div>

          <a
            href="https://github.com"
            target="_blank"
            rel="noopener noreferrer"
            className="text-xs text-white/25 hover:text-white/50 transition-colors font-mono"
          >
            GitHub ↗
          </a>
        </div>
      </header>

      {/* Main content */}
      <main className="max-w-3xl mx-auto px-6 py-10">
        {screen === 'setup' && (
          <SetupScreen onStart={handleStart} />
        )}
        {screen === 'interview' && config && (
          <InterviewScreen config={config} onComplete={handleComplete} />
        )}
        {screen === 'score' && config && (
          <ScoreScreen config={config} history={history} onRestart={handleRestart} />
        )}
      </main>

      {/* Footer */}
      <footer className="text-center py-6 text-xs text-white/15 font-mono">
        Built with Claude API · AI Pitch Coach
      </footer>
    </div>
  )
}
