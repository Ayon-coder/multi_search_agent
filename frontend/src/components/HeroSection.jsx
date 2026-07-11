import { useState, useRef } from 'react'
import { motion } from 'framer-motion'

const EXAMPLE_TOPICS = [
  'Future of quantum computing',
  'Latest breakthroughs in cancer immunotherapy',
  'How large language models work',
  'Climate change mitigation strategies 2025',
]

const AGENT_PILLS = [
  { icon: '🔍', label: 'Search', color: 'from-blue-500/20 to-cyan-500/20 border-blue-500/30' },
  { icon: '📖', label: 'Read',   color: 'from-purple-500/20 to-pink-500/20 border-purple-500/30' },
  { icon: '✍️', label: 'Write',  color: 'from-amber-500/20 to-orange-500/20 border-amber-500/30' },
  { icon: '⭐', label: 'Critic', color: 'from-emerald-500/20 to-teal-500/20 border-emerald-500/30' },
]

export default function HeroSection({ onSearch }) {
  const [input,   setInput]   = useState('')
  const [loading, setLoading] = useState(false)
  const inputRef = useRef()

  const submit = () => {
    const q = input.trim()
    if (!q || loading) return
    setLoading(true)
    onSearch(q)
  }

  const handleKey = (e) => {
    if (e.key === 'Enter') submit()
  }

  const useExample = (t) => {
    setInput(t)
    inputRef.current?.focus()
  }

  return (
    <div className="flex flex-col items-center justify-center min-h-[85vh] px-4 text-center">

      {/* Badge */}
      <motion.div
        initial={{ opacity: 0, y: -12 }}
        animate={{ opacity: 1, y: 0 }}
        transition={{ delay: 0.1 }}
        className="mb-8 inline-flex items-center gap-2 px-4 py-1.5 glass rounded-full border border-cyan-500/25 text-xs text-cyan-400/80 font-mono"
      >
        <span className="w-1.5 h-1.5 rounded-full bg-cyan-400 animate-pulse" />
        Multi-Agent AI Research Pipeline · Groq LLaMA-3.3-70B
      </motion.div>

      {/* Title */}
      <motion.h1
        initial={{ opacity: 0, y: 20 }}
        animate={{ opacity: 1, y: 0 }}
        transition={{ delay: 0.2, duration: 0.6 }}
        className="text-4xl sm:text-6xl md:text-7xl font-black leading-none mb-6 tracking-tight"
      >
        <span className="block text-white/90">Research</span>
        <span className="block neon-text">Anything.</span>
        <span className="block text-white/40 text-3xl sm:text-4xl md:text-5xl font-light mt-2">
          Powered by 4 AI agents.
        </span>
      </motion.h1>

      {/* Agent pipeline pills */}
      <motion.div
        initial={{ opacity: 0, y: 16 }}
        animate={{ opacity: 1, y: 0 }}
        transition={{ delay: 0.35 }}
        className="flex flex-wrap justify-center gap-2 mb-12"
      >
        {AGENT_PILLS.map((pill, i) => (
          <motion.div
            key={pill.label}
            initial={{ opacity: 0, scale: 0.8 }}
            animate={{ opacity: 1, scale: 1 }}
            transition={{ delay: 0.4 + i * 0.07 }}
            className={`flex items-center gap-1.5 px-3 py-1.5 rounded-full bg-gradient-to-r ${pill.color} border text-xs font-medium text-white/70`}
          >
            <span>{pill.icon}</span>
            <span>{pill.label}</span>
            {i < AGENT_PILLS.length - 1 && (
              <span className="ml-1 text-white/30">→</span>
            )}
          </motion.div>
        ))}
      </motion.div>

      {/* Search box */}
      <motion.div
        initial={{ opacity: 0, y: 24 }}
        animate={{ opacity: 1, y: 0 }}
        transition={{ delay: 0.45 }}
        className="w-full max-w-2xl"
      >
        <div className="relative group">
          {/* Glow behind input */}
          <div className="absolute -inset-0.5 bg-gradient-to-r from-cyan-500/30 to-purple-500/30 rounded-2xl blur-md opacity-0 group-focus-within:opacity-100 transition-opacity duration-500" />

          <div className="relative flex items-center glass rounded-2xl border border-white/10 group-focus-within:border-cyan-500/40 transition-colors duration-300 overflow-hidden">
            <span className="pl-5 text-xl shrink-0 pointer-events-none">🔍</span>

            <input
              ref={inputRef}
              value={input}
              onChange={e => setInput(e.target.value)}
              onKeyDown={handleKey}
              placeholder="Enter any research topic…"
              className="flex-1 bg-transparent px-4 py-5 text-base text-white placeholder:text-white/25 outline-none font-medium"
              disabled={loading}
            />

            <button
              onClick={submit}
              disabled={!input.trim() || loading}
              className="mr-2 shrink-0 px-5 py-3 rounded-xl font-semibold text-sm
                         bg-gradient-to-r from-cyan-500 to-cyan-400 text-[#030712]
                         disabled:opacity-30 disabled:cursor-not-allowed
                         hover:from-cyan-400 hover:to-cyan-300
                         active:scale-95 transition-all duration-150 cursor-pointer"
            >
              {loading ? (
                <span className="flex items-center gap-2">
                  <svg className="w-4 h-4 animate-spin" viewBox="0 0 24 24" fill="none">
                    <circle className="opacity-25" cx="12" cy="12" r="10" stroke="currentColor" strokeWidth="4" />
                    <path className="opacity-75" fill="currentColor" d="M4 12a8 8 0 018-8v8H4z" />
                  </svg>
                  Starting…
                </span>
              ) : 'Research →'}
            </button>
          </div>
        </div>

        {/* Example chips */}
        <div className="mt-5 flex flex-wrap justify-center gap-2">
          <span className="text-xs text-white/25 self-center mr-1">Try:</span>
          {EXAMPLE_TOPICS.map((t) => (
            <button
              key={t}
              onClick={() => useExample(t)}
              className="text-xs px-3 py-1.5 glass rounded-full border border-white/8
                         hover:border-cyan-500/40 hover:text-cyan-300 text-white/45
                         transition-all duration-200 cursor-pointer"
            >
              {t}
            </button>
          ))}
        </div>
      </motion.div>

      {/* Bottom hint */}
      <motion.p
        initial={{ opacity: 0 }}
        animate={{ opacity: 1 }}
        transition={{ delay: 0.9 }}
        className="mt-14 text-xs text-white/20 font-mono"
      >
        Search · Scrape · Write · Critique — all in one run
      </motion.p>
    </div>
  )
}
