import { motion } from 'framer-motion'
import AgentCard from './AgentCard'

export default function PipelineProgress({ steps, currentStep, phase }) {
  const doneCount = steps.filter(s => s.status === 'done').length
  const progress  = (doneCount / steps.length) * 100

  return (
    <div className="space-y-5">

      {/* Overall progress bar */}
      <div className="flex items-center gap-4">
        <div className="flex-1 h-1.5 bg-white/5 rounded-full overflow-hidden">
          <motion.div
            className="h-full rounded-full bg-gradient-to-r from-cyan-500 via-purple-500 to-emerald-500"
            initial={{ width: '0%' }}
            animate={{ width: `${progress}%` }}
            transition={{ duration: 0.6, ease: 'easeOut' }}
          />
        </div>
        <span className="text-xs font-mono text-white/35 shrink-0 w-14 text-right">
          {phase === 'complete' ? '✓ Done' : `${doneCount} / ${steps.length}`}
        </span>
      </div>

      {/* Step labels row */}
      <div className="relative flex items-center justify-between px-2 select-none">
        {/* Connector line */}
        <div className="absolute inset-y-1/2 left-0 right-0 h-px bg-white/8" />

        {steps.map((s, i) => {
          const isDone    = s.status === 'done'
          const isRunning = s.status === 'running'
          return (
            <div key={s.step} className="relative flex flex-col items-center gap-1 z-10">
              <motion.div
                animate={{
                  scale:       isRunning ? [1, 1.18, 1] : 1,
                  borderColor: isDone ? '#10b981' : isRunning ? '#00d4ff' : 'rgba(255,255,255,0.12)',
                }}
                transition={{ repeat: isRunning ? Infinity : 0, duration: 1.2 }}
                className="w-7 h-7 rounded-full glass border-2 flex items-center justify-center text-xs font-bold"
                style={{
                  background: isDone
                    ? 'rgba(16,185,129,0.15)'
                    : isRunning
                    ? 'rgba(0,212,255,0.15)'
                    : 'rgba(255,255,255,0.03)',
                  boxShadow: isDone
                    ? '0 0 12px rgba(16,185,129,0.3)'
                    : isRunning
                    ? '0 0 16px rgba(0,212,255,0.4)'
                    : 'none',
                }}
              >
                {isDone ? (
                  <svg className="w-3.5 h-3.5 text-emerald-400" fill="none" stroke="currentColor" strokeWidth="2.5" viewBox="0 0 24 24">
                    <path strokeLinecap="round" strokeLinejoin="round" d="M5 13l4 4L19 7" />
                  </svg>
                ) : (
                  <span className={isRunning ? 'text-cyan-400' : 'text-white/30'}>{s.step}</span>
                )}
              </motion.div>
              <span className={`text-[10px] font-mono hidden sm:block ${
                isDone ? 'text-emerald-400' : isRunning ? 'text-cyan-400' : 'text-white/25'
              }`}>
                {s.name.split(' ')[0]}
              </span>
            </div>
          )
        })}
      </div>

      {/* Agent cards grid */}
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
        {steps.map(s => (
          <AgentCard key={s.step} {...s} />
        ))}
      </div>

      {/* Running status message */}
      {phase === 'running' && (
        <motion.div
          key={currentStep}
          initial={{ opacity: 0, y: 6 }}
          animate={{ opacity: 1, y: 0 }}
          className="flex items-center gap-3 px-4 py-3 glass rounded-xl border border-cyan-500/20"
        >
          <div className="w-2 h-2 rounded-full bg-cyan-400 animate-pulse shrink-0" />
          <p className="text-sm text-white/60">
            <span className="text-cyan-400 font-medium">
              {steps.find(s => s.status === 'running')?.name ?? 'Pipeline'}
            </span>
            {' '}— {steps.find(s => s.status === 'running')?.message ?? 'Working…'}
          </p>
        </motion.div>
      )}
    </div>
  )
}
