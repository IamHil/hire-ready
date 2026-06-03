import React, { useState, useEffect, useRef } from 'react'
import { RotateCcw, TrendingUp, AlertCircle, CheckCircle, Lightbulb, ChevronDown, ChevronUp, Target } from 'lucide-react'
import { callGemini, buildScoringSystem } from '../lib/gemini'

const SCORE_LABELS = { relevance: 'Relevance', clarity: 'Clarity', confidence: 'Confidence', depth: 'Depth', structure: 'Structure' }
const RATING_LABELS = { good: '✓ Strong', ok: '~ Decent', improve: '↑ Needs work' }
const RATING_STYLES = {
  good: { badge: 'bg-green-500/15 text-green-300 border border-green-500/20' },
  ok: { badge: 'bg-amber-500/15 text-amber-300 border border-amber-500/20' },
  improve: { badge: 'bg-red-500/15 text-red-300 border border-red-500/20' },
}
const HIRING_COLORS = {
  'Strong Yes': 'text-green-400 bg-green-500/10 border-green-500/25',
  'Yes': 'text-blue-400 bg-blue-500/10 border-blue-500/25',
  'Maybe': 'text-amber-400 bg-amber-500/10 border-amber-500/25',
  'No': 'text-red-400 bg-red-500/10 border-red-500/25',
}

function barColor(s) {
  if (s >= 75) return '#4ade80'
  if (s >= 55) return '#fbbf24'
  return '#f87171'
}
function gradeColor(g) {
  if (!g) return '#E8EAF0'
  if (g.startsWith('A')) return '#4ade80'
  if (g.startsWith('B')) return '#4F8EF7'
  return '#fbbf24'
}

// Simple radar chart using SVG
function RadarChart({ scores }) {
  const keys = Object.keys(scores)
  const values = Object.values(scores)
  const n = keys.length
  const cx = 100, cy = 100, r = 75
  const angleStep = (2 * Math.PI) / n

  function point(i, val) {
    const angle = i * angleStep - Math.PI / 2
    const dist = (val / 100) * r
    return [cx + dist * Math.cos(angle), cy + dist * Math.sin(angle)]
  }
  function labelPoint(i) {
    const angle = i * angleStep - Math.PI / 2
    const dist = r + 18
    return [cx + dist * Math.cos(angle), cy + dist * Math.sin(angle)]
  }

  const gridLevels = [25, 50, 75, 100]
  const dataPath = values.map((v, i) => point(i, v)).map((p, i) => `${i === 0 ? 'M' : 'L'}${p[0]},${p[1]}`).join(' ') + 'Z'

  return (
    <svg viewBox="0 0 200 200" className="w-full max-w-[220px] mx-auto">
      {/* Grid rings */}
      {gridLevels.map(level => {
        const pts = keys.map((_, i) => point(i, level))
        const d = pts.map((p, i) => `${i === 0 ? 'M' : 'L'}${p[0]},${p[1]}`).join(' ') + 'Z'
        return <path key={level} d={d} fill="none" stroke="rgba(255,255,255,0.06)" strokeWidth="1" />
      })}
      {/* Spokes */}
      {keys.map((_, i) => {
        const [x, y] = point(i, 100)
        return <line key={i} x1={cx} y1={cy} x2={x} y2={y} stroke="rgba(255,255,255,0.06)" strokeWidth="1" />
      })}
      {/* Data area */}
      <path d={dataPath} fill="rgba(79,142,247,0.2)" stroke="#4F8EF7" strokeWidth="1.5" />
      {/* Dots */}
      {values.map((v, i) => {
        const [x, y] = point(i, v)
        return <circle key={i} cx={x} cy={y} r="3" fill="#4F8EF7" />
      })}
      {/* Labels */}
      {keys.map((k, i) => {
        const [x, y] = labelPoint(i)
        return (
          <text key={k} x={x} y={y} textAnchor="middle" dominantBaseline="middle" fontSize="8" fill="rgba(255,255,255,0.4)">
            {SCORE_LABELS[k] || k}
          </text>
        )
      })}
    </svg>
  )
}

function FeedbackCard({ f, index }) {
  const [open, setOpen] = useState(false)
  const s = RATING_STYLES[f.rating] || RATING_STYLES.ok
  return (
    <div className="glass rounded-xl overflow-hidden">
      <button
        className="w-full text-left px-4 py-3 flex items-center justify-between gap-3 hover:bg-white/03 transition-all"
        onClick={() => setOpen(o => !o)}
        style={{ background: 'transparent' }}
      >
        <div className="flex items-center gap-3 min-w-0">
          <span className={`flex-shrink-0 text-xs px-2.5 py-0.5 rounded-full ${s.badge}`}>
            {RATING_LABELS[f.rating]}
          </span>
          <p className="text-sm text-white/60 truncate">{f.q}</p>
        </div>
        {open ? <ChevronUp size={14} className="text-white/30 flex-shrink-0" /> : <ChevronDown size={14} className="text-white/30 flex-shrink-0" />}
      </button>
      {open && (
        <div className="px-4 pb-4 space-y-3 border-t" style={{ borderColor: 'rgba(255,255,255,0.06)' }}>
          {f.a && (
            <div className="pt-3">
              <p className="text-xs text-white/30 mb-1">Your answer summary</p>
              <p className="text-sm text-white/50 italic">"{f.a}"</p>
            </div>
          )}
          <div>
            <p className="text-xs text-white/30 mb-1">Feedback</p>
            <p className="text-sm text-white/70 leading-relaxed">{f.fb}</p>
          </div>
          {f.idealAnswer && (
            <div className="rounded-lg p-3" style={{ background: 'rgba(79,142,247,0.08)', border: '1px solid rgba(79,142,247,0.15)' }}>
              <p className="text-xs text-blue-400/60 mb-1 flex items-center gap-1"><Target size={10} /> Ideal answer would include</p>
              <p className="text-sm text-white/60 leading-relaxed">{f.idealAnswer}</p>
            </div>
          )}
        </div>
      )}
    </div>
  )
}

export default function ScoreScreen({ config, history, onRestart }) {
  const [report, setReport] = useState(null)
  const [error, setError] = useState('')
  const [mounted, setMounted] = useState(false)

  useEffect(() => { generateReport() }, [])
  useEffect(() => { if (report) setTimeout(() => setMounted(true), 150) }, [report])

  async function generateReport() {
    const { jd, bg, itype, level = 'mid' } = config
    const system = buildScoringSystem(jd, bg, itype, level)
    const transcript = history
      .filter(m => !(m.role === 'user' && m.content === 'Begin the interview now.'))
      .map(m => `[${m.role === 'assistant' ? 'INTERVIEWER' : 'CANDIDATE'}]: ${m.content}`)
      .join('\n\n')
    try {
      const raw = await callGemini(
        [{ role: 'user', content: `Score this interview transcript:\n\n${transcript}` }],
        system, 2000
      )
      const clean = raw.replace(/```json|```/g, '').trim()
      setReport(JSON.parse(clean))
    } catch (e) {
      setError(`Failed to generate report: ${e.message}`)
    }
  }

  if (error) return (
    <div className="max-w-2xl mx-auto text-center py-16 animate-fade-up">
      <AlertCircle className="mx-auto mb-4 text-red-400" size={32} />
      <p className="text-white/60 mb-6 text-sm">{error}</p>
      <button className="btn-ghost" onClick={onRestart}>Try again</button>
    </div>
  )

  if (!report) return (
    <div className="max-w-2xl mx-auto text-center py-20 animate-fade-up">
      <div className="w-10 h-10 border-2 border-blue-500/30 border-t-blue-500 rounded-full animate-spin mx-auto mb-5" />
      <p className="text-white/40 text-sm">Analyzing your performance...</p>
      <p className="text-white/20 text-xs mt-2">This takes 10–15 seconds</p>
    </div>
  )

  const hiringClass = HIRING_COLORS[report.hiringSignal] || HIRING_COLORS['Maybe']

  return (
    <div className="max-w-2xl mx-auto animate-fade-up space-y-4">

      {/* Hero score card */}
      <div className="glass rounded-2xl p-7">
        <div className="flex items-start justify-between mb-4">
          <div>
            <p className="text-xs font-mono text-white/30 uppercase tracking-widest mb-3">Performance Report</p>
            <div className="flex items-baseline gap-3">
              <span className="text-6xl font-display" style={{ color: gradeColor(report.grade) }}>{report.overall}</span>
              <span className="text-xl font-medium" style={{ color: gradeColor(report.grade) }}>{report.grade}</span>
            </div>
            <p className="text-white/50 text-sm mt-2 leading-relaxed max-w-sm">{report.verdict}</p>
          </div>
          {report.hiringSignal && (
            <div className={`flex-shrink-0 px-3 py-1.5 rounded-xl text-xs font-medium border ${hiringClass}`}>
              {report.hiringSignal}
            </div>
          )}
        </div>
      </div>

      {/* Radar + score bars side by side */}
      <div className="grid grid-cols-2 gap-4">
        <div className="glass rounded-2xl p-4 flex items-center justify-center">
          <RadarChart scores={report.scores} />
        </div>
        <div className="glass rounded-2xl p-4 space-y-3">
          {Object.entries(report.scores).map(([key, val]) => (
            <div key={key}>
              <div className="flex justify-between text-xs mb-1">
                <span className="text-white/40">{SCORE_LABELS[key] || key}</span>
                <span className="text-white/60">{val}</span>
              </div>
              <div className="h-1.5 bg-white/08 rounded-full overflow-hidden" style={{ background: 'rgba(255,255,255,0.08)' }}>
                <div
                  className="h-full rounded-full transition-all duration-1000"
                  style={{ width: mounted ? `${val}%` : '0%', background: barColor(val) }}
                />
              </div>
            </div>
          ))}
        </div>
      </div>

      {/* Strengths & improvements */}
      <div className="grid grid-cols-2 gap-4">
        <div className="glass rounded-xl p-4">
          <p className="text-xs font-mono text-green-400/50 uppercase tracking-widest mb-3 flex items-center gap-1.5">
            <CheckCircle size={11} /> Strengths
          </p>
          <ul className="space-y-2">
            {(report.strengths || []).map((s, i) => (
              <li key={i} className="text-sm text-white/60 flex items-start gap-2">
                <span className="text-green-400 mt-0.5 flex-shrink-0">›</span>{s}
              </li>
            ))}
          </ul>
        </div>
        <div className="glass rounded-xl p-4">
          <p className="text-xs font-mono text-amber-400/50 uppercase tracking-widest mb-3 flex items-center gap-1.5">
            <TrendingUp size={11} /> To improve
          </p>
          <ul className="space-y-2">
            {(report.improvements || []).map((s, i) => (
              <li key={i} className="text-sm text-white/60 flex items-start gap-2">
                <span className="text-amber-400 mt-0.5 flex-shrink-0">›</span>{s}
              </li>
            ))}
          </ul>
        </div>
      </div>

      {/* Per-question feedback — collapsible */}
      <div>
        <p className="text-xs font-mono text-white/30 uppercase tracking-widest mb-3">Question Breakdown</p>
        <div className="space-y-2">
          {(report.feedbacks || []).map((f, i) => <FeedbackCard key={i} f={f} index={i} />)}
        </div>
      </div>

      {/* Top tip */}
      <div className="glass rounded-xl p-4" style={{ borderColor: 'rgba(79,142,247,0.15)' }}>
        <p className="text-xs font-mono text-blue-400/50 uppercase tracking-widest mb-2 flex items-center gap-1.5">
          <Lightbulb size={11} /> Top tip for next time
        </p>
        <p className="text-sm text-white/65 leading-relaxed">{report.topTip}</p>
      </div>

      <div className="flex justify-center pb-4">
        <button className="btn-ghost flex items-center gap-2" onClick={onRestart}>
          <RotateCcw size={14} /> New interview
        </button>
      </div>
    </div>
  )
}