import React, { useState } from 'react'
import { Briefcase, User, ChevronRight, Zap, Info } from 'lucide-react'

const LEVELS = [
  { value: 'intern', label: 'Intern / Fresher', desc: 'Foundational questions, learning potential' },
  { value: 'mid', label: 'Junior / Mid', desc: 'Real experience expected, moderately hard' },
  { value: 'senior', label: 'Senior / Lead', desc: 'Hard scenarios, leadership, system design' },
]

export default function SetupScreen({ onStart }) {
  const [jd, setJd] = useState('')
  const [bg, setBg] = useState('')
  const [itype, setItype] = useState('mixed')
  const [qcount, setQcount] = useState(5)
  const [level, setLevel] = useState('mid')
  const [loading, setLoading] = useState(false)

  const jdOk = jd.trim().length > 30
  const bgOk = bg.trim().length > 20
  const ready = jdOk && bgOk

  async function handleStart() {
    if (!ready) return
    setLoading(true)
    await onStart({ jd, bg, itype, qcount, level })
    setLoading(false)
  }

  return (
    <div className="animate-fade-up">
      {/* Hero */}
      <div className="text-center mb-10">
        <div className="inline-flex items-center gap-2 glass rounded-full px-4 py-2 text-xs text-blue-300 mb-6 font-mono">
          <span className="w-1.5 h-1.5 rounded-full bg-blue-400 animate-pulse-dot" />
          AI-POWERED INTERVIEW SIMULATOR
        </div>
        <h1 className="font-display text-4xl md:text-5xl text-white mb-3 glow-text">
          Nail your next interview
        </h1>
        <p className="text-white/40 text-base max-w-md mx-auto">
          Paste a job description, describe your background — Alex will grill you and give you a full performance report.
        </p>
      </div>

      <div className="max-w-3xl mx-auto">
        {/* Text inputs */}
        <div className="grid md:grid-cols-2 gap-4 mb-4">
          <div>
            <label className="field-label flex items-center justify-between">
              <span className="flex items-center gap-1.5"><Briefcase size={11} /> Job Description</span>
              <span className={`text-xs transition-colors ${jdOk ? 'text-green-400' : 'text-white/20'}`}>
                {jdOk ? '✓ good' : `${jd.trim().length}/30 min`}
              </span>
            </label>
            <textarea
              className="field-input"
              rows={9}
              placeholder="Paste the full job description — role, responsibilities, requirements..."
              value={jd}
              onChange={e => setJd(e.target.value)}
            />
          </div>
          <div>
            <label className="field-label flex items-center justify-between">
              <span className="flex items-center gap-1.5"><User size={11} /> Your Background</span>
              <span className={`text-xs transition-colors ${bgOk ? 'text-green-400' : 'text-white/20'}`}>
                {bgOk ? '✓ good' : `${bg.trim().length}/20 min`}
              </span>
            </label>
            <textarea
              className="field-input"
              rows={9}
              placeholder="e.g. Final-year CS student. Built 3 ML projects. Strong in Python, PyTorch, SQL. Interned at a startup..."
              value={bg}
              onChange={e => setBg(e.target.value)}
            />
          </div>
        </div>

        {/* Level selector */}
        <div className="mb-4">
          <label className="field-label">Your Level</label>
          <div className="grid grid-cols-3 gap-2">
            {LEVELS.map(l => (
              <button
                key={l.value}
                onClick={() => setLevel(l.value)}
                className={`text-left p-3 rounded-xl border transition-all ${
                  level === l.value
                    ? 'border-blue-500/50 bg-blue-500/10 text-white'
                    : 'border-white/08 bg-white/02 text-white/40 hover:text-white/70 hover:border-white/15'
                }`}
                style={{ borderColor: level === l.value ? 'rgba(79,142,247,0.5)' : 'rgba(255,255,255,0.08)', background: level === l.value ? 'rgba(79,142,247,0.1)' : 'rgba(255,255,255,0.02)' }}
              >
                <p className="text-sm font-medium mb-0.5">{l.label}</p>
                <p className="text-xs opacity-60 leading-tight">{l.desc}</p>
              </button>
            ))}
          </div>
        </div>

        {/* Interview type + question count */}
        <div className="flex flex-wrap gap-3 mb-6">
          <div>
            <label className="field-label">Interview Type</label>
            <select className="field-select" value={itype} onChange={e => setItype(e.target.value)}>
              <option value="behavioral">Behavioral (STAR)</option>
              <option value="technical">Technical</option>
              <option value="mixed">Mixed — recommended</option>
            </select>
          </div>
          <div>
            <label className="field-label">Questions</label>
            <select className="field-select" value={qcount} onChange={e => setQcount(parseInt(e.target.value))}>
              <option value={3}>3 — Quick (10 min)</option>
              <option value={5}>5 — Standard (20 min)</option>
              <option value={7}>7 — Full round (30 min)</option>
            </select>
          </div>
        </div>

        <div className="flex items-center justify-between">
          <p className="text-xs text-white/25 flex items-center gap-1.5">
            {ready
              ? <><span className="text-green-400">✓</span> Ready — good luck!</>
              : <><Info size={11} /> Fill in both fields to continue</>}
          </p>
          <button
            className="btn-primary flex items-center gap-2"
            onClick={handleStart}
            disabled={!ready || loading}
          >
            {loading ? (
              <>
                <span className="w-4 h-4 border-2 border-white/30 border-t-white rounded-full animate-spin" />
                Briefing Alex...
              </>
            ) : (
              <>
                <Zap size={15} />
                Start Interview
                <ChevronRight size={15} />
              </>
            )}
          </button>
        </div>
      </div>
    </div>
  )
}