import { useState, useCallback } from 'react'
import { motion, AnimatePresence } from 'framer-motion'
import ReactMarkdown from 'react-markdown'
import remarkGfm from 'remark-gfm'

// ── Parse critic feedback ──────────────────────────────────────────────────
function extractBullets(section) {
  if (!section?.[1]) return []
  return section[1]
    .split('\n')
    .map(l => l.replace(/^[\s\-*•·]+/, '').trim())
    .filter(l => l.length > 5)
    .slice(0, 5)
}

function parseFeedback(text = '') {
  const scoreMatch   = text.match(/Score:\s*(\d+)\s*\/\s*10/i)
  const score        = scoreMatch ? parseInt(scoreMatch[1], 10) : null

  const strengthsSec    = text.match(/Strengths?:?\s*([\s\S]*?)(?=Areas\s+to|Weakness|One.?line|$)/i)
  const improvementsSec = text.match(/Areas?\s+to\s+Improve[:\s]*([\s\S]*?)(?=One.?line|Verdict\s*:|$)/i)

  const strengths    = extractBullets(strengthsSec)
  const improvements = extractBullets(improvementsSec)
  const verdict      = text.match(/One.?line\s+verdict[:\s]*(.+)/i)?.[1]?.trim()

  return { score, strengths, improvements, verdict, raw: text }
}

// ── Score ring ─────────────────────────────────────────────────────────────
function ScoreRing({ score }) {
  const pct        = score != null ? score / 10 : 0
  const r          = 36
  const circ       = 2 * Math.PI * r
  const dashOffset = circ * (1 - pct)
  const color      = score >= 8 ? '#10b981' : score >= 5 ? '#f59e0b' : '#ef4444'

  return (
    <div className="relative w-24 h-24 shrink-0">
      <svg className="w-full h-full -rotate-90" viewBox="0 0 88 88">
        <circle cx="44" cy="44" r={r} fill="none" stroke="rgba(255,255,255,0.06)" strokeWidth="6" />
        <motion.circle
          cx="44" cy="44" r={r}
          fill="none"
          stroke={color}
          strokeWidth="6"
          strokeLinecap="round"
          strokeDasharray={circ}
          initial={{ strokeDashoffset: circ }}
          animate={{ strokeDashoffset: dashOffset }}
          transition={{ duration: 1.2, delay: 0.3, ease: 'easeOut' }}
          style={{ filter: `drop-shadow(0 0 6px ${color}90)` }}
        />
      </svg>
      <div className="absolute inset-0 flex flex-col items-center justify-center">
        <span className="text-2xl font-black" style={{ color }}>{score ?? '—'}</span>
        <span className="text-[10px] text-white/30 font-mono">/10</span>
      </div>
    </div>
  )
}

// ── Markdown renderer ──────────────────────────────────────────────────────
const MD_COMPONENTS = {
  h1: ({ children }) => <h1 className="text-2xl font-bold text-white/90 mt-8 mb-3 first:mt-0">{children}</h1>,
  h2: ({ children }) => <h2 className="text-xl font-semibold text-white/80 mt-6 mb-2.5 pb-2 border-b border-white/8">{children}</h2>,
  h3: ({ children }) => <h3 className="text-base font-semibold text-cyan-400/90 mt-5 mb-2">{children}</h3>,
  p:  ({ children }) => <p  className="text-[15px] text-white/60 leading-7 mb-4">{children}</p>,
  ul: ({ children }) => <ul className="space-y-1.5 mb-4 pl-4">{children}</ul>,
  ol: ({ children }) => <ol className="list-decimal space-y-1.5 mb-4 pl-5 text-white/60 text-[15px]">{children}</ol>,
  li: ({ children }) => (
    <li className="flex items-start gap-2 text-white/60 text-[15px] leading-6">
      <span className="mt-2 w-1.5 h-1.5 rounded-full bg-cyan-500/60 shrink-0" />
      <span>{children}</span>
    </li>
  ),
  strong: ({ children }) => <strong className="text-white/85 font-semibold">{children}</strong>,
  a:  ({ href, children }) => (
    <a href={href} target="_blank" rel="noopener noreferrer"
       className="text-cyan-400 hover:text-cyan-300 underline underline-offset-2 transition-colors">
      {children}
    </a>
  ),
  code: ({ inline, children }) => inline
    ? <code className="px-1.5 py-0.5 rounded bg-white/8 text-cyan-300 font-mono text-[13px]">{children}</code>
    : <pre className="p-4 my-4 rounded-xl bg-white/4 border border-white/8 overflow-x-auto">
        <code className="text-[13px] font-mono text-white/70">{children}</code>
      </pre>,
  blockquote: ({ children }) => (
    <blockquote className="border-l-2 border-cyan-500/50 pl-4 my-4 text-white/50 italic">{children}</blockquote>
  ),
}

// ── Main component ─────────────────────────────────────────────────────────
export default function ResultsDisplay({ results, topic }) {
  const [tab,     setTab]     = useState('report')
  const [copied,  setCopied]  = useState(false)

  const fb = parseFeedback(results.feedback)

  const copy = useCallback(async () => {
    try {
      await navigator.clipboard.writeText(results.report)
      setCopied(true)
      setTimeout(() => setCopied(false), 2000)
    } catch { /* clipboard blocked */ }
  }, [results.report])

  return (
    <div className="glass-card overflow-hidden">

      {/* ── Tab header ────────────────────────────────────── */}
      <div className="flex items-center justify-between px-6 py-4 border-b border-white/6">
        <div className="flex gap-1 p-1 bg-white/4 rounded-xl">
          {['report', 'feedback'].map(t => (
            <button
              key={t}
              onClick={() => setTab(t)}
              className={`px-4 py-1.5 rounded-lg text-sm font-medium capitalize transition-all duration-200 cursor-pointer ${
                tab === t
                  ? 'bg-gradient-to-r from-cyan-500/20 to-purple-500/20 text-white border border-white/10'
                  : 'text-white/40 hover:text-white/65'
              }`}
            >
              {t === 'report' ? '📄 Report' : '⭐ Feedback'}
            </button>
          ))}
        </div>

        {tab === 'report' && (
          <button
            onClick={copy}
            className="flex items-center gap-2 px-3 py-1.5 glass rounded-lg text-xs text-white/45
                       hover:text-white/75 border border-white/8 hover:border-white/20 transition-all cursor-pointer"
          >
            {copied ? '✓ Copied' : '⧉ Copy'}
          </button>
        )}
      </div>

      {/* ── Tab panels ────────────────────────────────────── */}
      <AnimatePresence mode="wait">
        {tab === 'report' && (
          <motion.div
            key="report"
            initial={{ opacity: 0, x: -12 }}
            animate={{ opacity: 1, x: 0 }}
            exit={{ opacity: 0, x: 12 }}
            transition={{ duration: 0.25 }}
            className="px-6 sm:px-8 py-7 max-h-[70vh] overflow-y-auto"
          >
            <ReactMarkdown remarkPlugins={[remarkGfm]} components={MD_COMPONENTS}>
              {results.report}
            </ReactMarkdown>
          </motion.div>
        )}

        {tab === 'feedback' && (
          <motion.div
            key="feedback"
            initial={{ opacity: 0, x: 12 }}
            animate={{ opacity: 1, x: 0 }}
            exit={{ opacity: 0, x: -12 }}
            transition={{ duration: 0.25 }}
            className="px-6 sm:px-8 py-7 space-y-6"
          >
            {/* Score + verdict */}
            <div className="flex flex-col sm:flex-row items-start sm:items-center gap-6 p-5 bg-white/3 rounded-2xl border border-white/6">
              <ScoreRing score={fb.score} />
              <div className="space-y-2">
                <p className="text-xs text-white/35 uppercase tracking-widest font-mono">Quality Score</p>
                <p className="text-lg font-semibold text-white/85">
                  {fb.score != null
                    ? fb.score >= 8 ? 'Excellent Research' : fb.score >= 6 ? 'Good Research' : 'Needs Improvement'
                    : 'Evaluated'}
                </p>
                {fb.verdict && (
                  <p className="text-sm text-white/50 italic">"{fb.verdict}"</p>
                )}
              </div>
            </div>

            {/* Strengths */}
            {fb.strengths.length > 0 && (
              <div className="space-y-3">
                <h4 className="text-sm font-semibold text-emerald-400 flex items-center gap-2">
                  <span className="w-4 h-4 rounded-full bg-emerald-500/20 flex items-center justify-center text-[10px]">✓</span>
                  Strengths
                </h4>
                <ul className="space-y-2">
                  {fb.strengths.map((s, i) => (
                    <motion.li
                      key={i}
                      initial={{ opacity: 0, x: -10 }}
                      animate={{ opacity: 1, x: 0 }}
                      transition={{ delay: i * 0.08 }}
                      className="flex items-start gap-3 p-3 bg-emerald-500/5 rounded-xl border border-emerald-500/15"
                    >
                      <span className="w-1.5 h-1.5 rounded-full bg-emerald-400 mt-2 shrink-0" />
                      <span className="text-sm text-white/65">{s}</span>
                    </motion.li>
                  ))}
                </ul>
              </div>
            )}

            {/* Improvements */}
            {fb.improvements.length > 0 && (
              <div className="space-y-3">
                <h4 className="text-sm font-semibold text-amber-400 flex items-center gap-2">
                  <span className="w-4 h-4 rounded-full bg-amber-500/20 flex items-center justify-center text-[10px]">↑</span>
                  Areas to Improve
                </h4>
                <ul className="space-y-2">
                  {fb.improvements.map((s, i) => (
                    <motion.li
                      key={i}
                      initial={{ opacity: 0, x: -10 }}
                      animate={{ opacity: 1, x: 0 }}
                      transition={{ delay: i * 0.08 }}
                      className="flex items-start gap-3 p-3 bg-amber-500/5 rounded-xl border border-amber-500/15"
                    >
                      <span className="w-1.5 h-1.5 rounded-full bg-amber-400 mt-2 shrink-0" />
                      <span className="text-sm text-white/65">{s}</span>
                    </motion.li>
                  ))}
                </ul>
              </div>
            )}

            {/* Raw fallback */}
            {fb.strengths.length === 0 && fb.improvements.length === 0 && (
              <div className="p-4 bg-white/3 rounded-xl border border-white/6">
                <p className="text-sm text-white/55 leading-7 whitespace-pre-wrap">{fb.raw}</p>
              </div>
            )}
          </motion.div>
        )}
      </AnimatePresence>
    </div>
  )
}
