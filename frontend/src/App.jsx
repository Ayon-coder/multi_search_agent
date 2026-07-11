import { useState, useCallback } from 'react'
import { motion, AnimatePresence } from 'framer-motion'
import Background3D from './components/Background3D'
import HeroSection from './components/HeroSection'
import PipelineProgress from './components/PipelineProgress'
import ResultsDisplay from './components/ResultsDisplay'

const INITIAL_STEPS = [
  { step: 1, name: 'Search Agent',  icon: '🔍', description: 'Web intelligence gathering', status: 'pending', message: '', data: null },
  { step: 2, name: 'Reader Agent',  icon: '📖', description: 'Deep content extraction',    status: 'pending', message: '', data: null },
  { step: 3, name: 'Writer Agent',  icon: '✍️', description: 'Report synthesis',            status: 'pending', message: '', data: null },
  { step: 4, name: 'Critic Agent',  icon: '⭐', description: 'Quality evaluation',          status: 'pending', message: '', data: null },
]

export default function App() {
  const [phase,       setPhase]       = useState('idle')   // idle | running | complete | error
  const [topic,       setTopic]       = useState('')
  const [steps,       setSteps]       = useState(INITIAL_STEPS)
  const [currentStep, setCurrentStep] = useState(0)
  const [results,     setResults]     = useState(null)
  const [errorMsg,    setErrorMsg]    = useState('')

  const startResearch = useCallback(async (researchTopic) => {
    setTopic(researchTopic)
    setPhase('running')
    setSteps(INITIAL_STEPS)
    setCurrentStep(0)
    setResults(null)
    setErrorMsg('')

    try {
      const response = await fetch('/api/research', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ topic: researchTopic }),
      })

      if (!response.ok) throw new Error(`Server error: ${response.status}`)

      const reader  = response.body.getReader()
      const decoder = new TextDecoder()
      let buffer    = ''

      while (true) {
        const { done, value } = await reader.read()
        if (done) break
        buffer += decoder.decode(value, { stream: true })
        const lines = buffer.split('\n')
        buffer = lines.pop() ?? ''

        for (const line of lines) {
          if (!line.startsWith('data: ')) continue
          const raw = line.slice(6).trim()
          if (!raw) continue
          try {
            const ev = JSON.parse(raw)

            if (ev.type === 'step_start') {
              setCurrentStep(ev.step)
              setSteps(prev => prev.map(s =>
                s.step === ev.step ? { ...s, status: 'running', message: ev.message } : s
              ))
            } else if (ev.type === 'step_done') {
              setSteps(prev => prev.map(s =>
                s.step === ev.step ? { ...s, status: 'done', data: ev.data } : s
              ))
            } else if (ev.type === 'complete') {
              setResults({ report: ev.report, feedback: ev.feedback })
              setPhase('complete')
            } else if (ev.type === 'error') {
              setPhase('error')
              setErrorMsg(ev.message)
            }
          } catch { /* skip malformed line */ }
        }
      }
    } catch (err) {
      setPhase('error')
      setErrorMsg(err.message)
    }
  }, [])

  const reset = useCallback(() => {
    setPhase('idle')
    setSteps(INITIAL_STEPS)
    setCurrentStep(0)
    setResults(null)
    setErrorMsg('')
  }, [])

  const isActive = phase !== 'idle'

  return (
    <div className="relative min-h-screen bg-[#030712] text-white overflow-x-hidden">

      {/* ── Fixed 3-D canvas background ─────────────────────── */}
      <div className="fixed inset-0 z-0 pointer-events-none">
        <Background3D phase={phase} steps={isActive ? steps : null} />
      </div>

      {/* ── Radial gradient overlay ──────────────────────────── */}
      <div
        className="fixed inset-0 z-0 pointer-events-none"
        style={{ background: 'radial-gradient(ellipse 80% 60% at 50% 0%, rgba(0,212,255,0.06) 0%, transparent 70%)' }}
      />

      {/* ── Header ──────────────────────────────────────────── */}
      <header className="relative z-20 flex items-center justify-between px-5 py-3 glass border-b border-white/[0.05]">
        <div className="flex items-center gap-3">
          <div className="w-8 h-8 rounded-lg bg-gradient-to-br from-cyan-400 to-purple-600 flex items-center justify-center font-black text-sm select-none">
            N
          </div>
          <span className="font-semibold text-white/90 tracking-tight">Neural Research</span>
        </div>
        <span className="text-[11px] font-mono text-white/30 hidden sm:block">4-Agent · Groq · LangGraph</span>
      </header>

      {/* ── Main content ────────────────────────────────────── */}
      <main className="relative z-10 w-full max-w-6xl mx-auto px-4 pb-16">
        <AnimatePresence mode="wait">

          {/* IDLE – hero */}
          {phase === 'idle' && (
            <motion.div
              key="hero"
              initial={{ opacity: 0, y: 24 }}
              animate={{ opacity: 1, y: 0 }}
              exit={{ opacity: 0, y: -20 }}
              transition={{ duration: 0.45 }}
            >
              <HeroSection onSearch={startResearch} />
            </motion.div>
          )}

          {/* RUNNING / COMPLETE – pipeline */}
          {(phase === 'running' || phase === 'complete') && (
            <motion.div
              key="pipeline"
              initial={{ opacity: 0, y: 32 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ duration: 0.5 }}
              className="pt-8 space-y-8"
            >
              {/* Topic bar */}
              <div className="flex flex-wrap items-center justify-between gap-4">
                <div>
                  <p className="text-[11px] text-white/35 uppercase tracking-widest mb-1">Research Topic</p>
                  <h2 className="text-xl sm:text-2xl font-semibold text-white/90 line-clamp-1 max-w-xl">{topic}</h2>
                </div>
                {phase === 'complete' && (
                  <motion.button
                    initial={{ opacity: 0, scale: 0.9 }}
                    animate={{ opacity: 1, scale: 1 }}
                    onClick={reset}
                    className="px-5 py-2.5 glass rounded-xl text-sm font-medium text-cyan-400
                               hover:text-cyan-300 hover:border-cyan-500/40 border border-white/10
                               transition-all duration-200 cursor-pointer"
                  >
                    + New Research
                  </motion.button>
                )}
              </div>

              <PipelineProgress steps={steps} currentStep={currentStep} phase={phase} />

              <AnimatePresence>
                {phase === 'complete' && results && (
                  <motion.div
                    key="results"
                    initial={{ opacity: 0, y: 40 }}
                    animate={{ opacity: 1, y: 0 }}
                    transition={{ duration: 0.6, delay: 0.15 }}
                  >
                    <ResultsDisplay results={results} topic={topic} />
                  </motion.div>
                )}
              </AnimatePresence>
            </motion.div>
          )}

          {/* ERROR */}
          {phase === 'error' && (
            <motion.div
              key="error"
              initial={{ opacity: 0, scale: 0.95 }}
              animate={{ opacity: 1, scale: 1 }}
              className="flex flex-col items-center justify-center min-h-[65vh] gap-6 text-center"
            >
              <div className="text-5xl">⚠️</div>
              <h2 className="text-2xl font-semibold text-red-400">Pipeline Failed</h2>
              <p className="text-white/50 max-w-md text-sm">{errorMsg}</p>
              <button
                onClick={reset}
                className="mt-2 px-6 py-3 rounded-xl border border-red-500/40 bg-red-500/10
                           hover:bg-red-500/20 text-red-300 text-sm font-medium transition-all cursor-pointer"
              >
                Try Again
              </button>
            </motion.div>
          )}

        </AnimatePresence>
      </main>
    </div>
  )
}
