import { useRef, useState } from 'react'
import { motion } from 'framer-motion'
import clsx from 'clsx'

const STATUS_META = {
  pending: {
    ring:   'border-white/10',
    badge:  'bg-white/8 text-white/30',
    label:  'Waiting',
    dot:    'bg-white/20',
  },
  running: {
    ring:   'agent-running',
    badge:  'bg-cyan-500/15 text-cyan-400',
    label:  'Running',
    dot:    'bg-cyan-400 animate-pulse',
  },
  done: {
    ring:   'agent-done',
    badge:  'bg-emerald-500/15 text-emerald-400',
    label:  'Done',
    dot:    'bg-emerald-400',
  },
  error: {
    ring:   'border-red-500/40',
    badge:  'bg-red-500/15 text-red-400',
    label:  'Error',
    dot:    'bg-red-400',
  },
}

export default function AgentCard({ step, name, icon, description, status, message, data }) {
  const cardRef = useRef()
  const [tilt, setTilt] = useState({ x: 0, y: 0 })

  const meta = STATUS_META[status] || STATUS_META.pending

  const handleMouseMove = (e) => {
    const rect = cardRef.current?.getBoundingClientRect()
    if (!rect) return
    const nx = (e.clientX - rect.left) / rect.width  - 0.5
    const ny = (e.clientY - rect.top)  / rect.height - 0.5
    setTilt({ x: ny * -12, y: nx * 12 })
  }

  const handleMouseLeave = () => setTilt({ x: 0, y: 0 })

  return (
    <motion.div
      ref={cardRef}
      onMouseMove={handleMouseMove}
      onMouseLeave={handleMouseLeave}
      style={{
        transform: `perspective(900px) rotateX(${tilt.x}deg) rotateY(${tilt.y}deg) translateZ(${status === 'running' ? '6px' : '0'})`,
        transition: tilt.x === 0 && tilt.y === 0 ? 'transform 0.55s ease' : 'transform 0.08s ease',
        willChange: 'transform',
      }}
      initial={{ opacity: 0, y: 20 }}
      animate={{ opacity: 1, y: 0 }}
      transition={{ delay: (step - 1) * 0.08 }}
      className={clsx(
        'relative glass-card p-5 flex flex-col gap-3 overflow-hidden border',
        meta.ring,
      )}
    >
      {/* Shimmer streak on running */}
      {status === 'running' && (
        <div
          className="absolute inset-0 pointer-events-none"
          style={{
            background: 'linear-gradient(105deg, transparent 40%, rgba(0,212,255,0.06) 50%, transparent 60%)',
            backgroundSize: '200% 100%',
            animation: 'shimmer 2s linear infinite',
          }}
        />
      )}

      {/* Header row */}
      <div className="flex items-start justify-between gap-2">
        <div className="flex items-center gap-3">
          <div className={clsx(
            'w-10 h-10 rounded-xl flex items-center justify-center text-xl shrink-0 transition-all',
            status === 'running' ? 'bg-cyan-500/15 shadow-[0_0_16px_rgba(0,212,255,0.3)]' :
            status === 'done'    ? 'bg-emerald-500/15' : 'bg-white/5',
          )}>
            {icon}
          </div>
          <div>
            <p className="text-xs text-white/35 font-mono mb-0.5">AGENT {step}</p>
            <h3 className="font-semibold text-sm text-white/90 leading-tight">{name}</h3>
          </div>
        </div>

        {/* Status badge */}
        <span className={clsx('flex items-center gap-1.5 px-2.5 py-1 rounded-full text-[10px] font-semibold uppercase tracking-wider shrink-0', meta.badge)}>
          <span className={clsx('w-1.5 h-1.5 rounded-full', meta.dot)} />
          {meta.label}
        </span>
      </div>

      {/* Description / message */}
      <p className="text-xs text-white/40 leading-relaxed">
        {status === 'pending' ? description : (message || description)}
      </p>

      {/* Progress bar */}
      <div className="h-0.5 w-full bg-white/5 rounded-full overflow-hidden">
        <motion.div
          className={clsx(
            'h-full rounded-full',
            status === 'done'    ? 'bg-emerald-400' :
            status === 'running' ? 'bg-gradient-to-r from-cyan-500 to-purple-500' :
            'bg-white/10',
          )}
          initial={{ width: '0%' }}
          animate={{
            width: status === 'done' ? '100%' : status === 'running' ? '65%' : '0%',
          }}
          transition={{ duration: 0.8, ease: 'easeOut' }}
        />
      </div>

      {/* Data preview (done state) */}
      {status === 'done' && data && (
        <motion.div
          initial={{ opacity: 0, height: 0 }}
          animate={{ opacity: 1, height: 'auto' }}
          transition={{ duration: 0.35 }}
          className="overflow-hidden"
        >
          <div className="mt-1 p-3 bg-white/3 rounded-xl border border-white/6">
            <p className="text-[11px] text-white/30 uppercase tracking-wider mb-1.5 font-mono">Preview</p>
            <p className="text-xs text-white/55 leading-relaxed line-clamp-4">{data}</p>
          </div>
        </motion.div>
      )}

      {/* Running spinner overlay corner */}
      {status === 'running' && (
        <div className="absolute top-3 right-3">
          <div className="w-4 h-4 border-2 border-cyan-500/30 border-t-cyan-400 rounded-full animate-spin" />
        </div>
      )}
    </motion.div>
  )
}
