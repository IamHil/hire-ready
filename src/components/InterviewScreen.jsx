import React, { useState, useEffect, useRef } from 'react'
import { Send, Clock, FileText } from 'lucide-react'
import { callGemini, buildInterviewSystem } from '../lib/gemini'

export default function InterviewScreen({ config, onComplete }) {
  const [messages, setMessages] = useState([])
  const [history, setHistory] = useState([])
  const [answer, setAnswer] = useState('')
  const [typing, setTyping] = useState(false)
  const [waiting, setWaiting] = useState(false)
  const [answerCount, setAnswerCount] = useState(0)
  const [done, setDone] = useState(false)
  const [error, setError] = useState('')
  const [elapsed, setElapsed] = useState(0)
  const [retrying, setRetrying] = useState(false)
  const messagesEndRef = useRef(null)
  const textareaRef = useRef(null)
  const timerRef = useRef(null)
  const lastHistoryRef = useRef([])

  const { jd, bg, itype, qcount, level = 'mid' } = config
  const system = buildInterviewSystem(jd, bg, itype, qcount, level)

  useEffect(() => { startSession() }, [])
  useEffect(() => {
    messagesEndRef.current?.scrollIntoView({ behavior: 'smooth' })
  }, [messages, typing])

  // Per-question elapsed timer
  useEffect(() => {
    if (waiting && !done) {
      setElapsed(0)
      timerRef.current = setInterval(() => setElapsed(s => s + 1), 1000)
    } else {
      clearInterval(timerRef.current)
    }
    return () => clearInterval(timerRef.current)
  }, [waiting, done])

  async function startSession() {
    setError('')
    setTyping(true)
    try {
      const initHistory = [{ role: 'user', content: 'Begin the interview now.' }]
      const reply = await callGemini(initHistory, system)
      const newHistory = [...initHistory, { role: 'assistant', content: reply }]
      setHistory(newHistory)
      lastHistoryRef.current = newHistory
      setMessages([{ role: 'interviewer', text: reply }])
      setWaiting(true)
    } catch (e) {
      setError(e.message)
    }
    setTyping(false)
  }

  async function submit() {
    if (!answer.trim() || !waiting || done) return
    const text = answer.trim()
    setAnswer('')
    setWaiting(false)
    setError('')

    const userMsg = { role: 'user', content: text }
    const newHistory = [...history, userMsg]
    setHistory(newHistory)
    lastHistoryRef.current = newHistory
    setMessages(prev => [...prev, { role: 'user', text }])
    const newCount = answerCount + 1
    setAnswerCount(newCount)

    setTyping(true)
    try {
      const reply = await callGemini(newHistory, system)
      const updatedHistory = [...newHistory, { role: 'assistant', content: reply }]
      setHistory(updatedHistory)
      lastHistoryRef.current = updatedHistory

      if (reply.includes('INTERVIEW_COMPLETE') || newCount >= qcount) {
        setMessages(prev => [...prev, { role: 'interviewer', text: "That's a wrap! Great session. Generating your full performance report now..." }])
        setDone(true)
        setTimeout(() => onComplete(updatedHistory, newCount), 1800)
      } else {
        setMessages(prev => [...prev, { role: 'interviewer', text: reply }])
        setWaiting(true)
        textareaRef.current?.focus()
      }
    } catch (e) {
      setError(e.message)
      setWaiting(true)
    }
    setTyping(false)
  }

  async function handleRetry() {
    setRetrying(true)
    setError('')
    setTyping(true)
    try {
      const reply = await callGemini(lastHistoryRef.current, system)
      const updatedHistory = [...lastHistoryRef.current, { role: 'assistant', content: reply }]
      setHistory(updatedHistory)
      lastHistoryRef.current = updatedHistory
      setMessages(prev => [...prev, { role: 'interviewer', text: reply }])
      setWaiting(true)
    } catch (e) {
      setError(e.message)
    }
    setTyping(false)
    setRetrying(false)
  }

  function handleKey(e) {
    if (e.key === 'Enter' && !e.shiftKey) { e.preventDefault(); submit() }
  }

  const wordCount = answer.trim() ? answer.trim().split(/\s+/).length : 0
  const wordHint = wordCount < 20 ? 'too brief' : wordCount < 80 ? 'good length' : 'detailed'
  const wordColor = wordCount < 20 ? 'text-red-400' : wordCount < 80 ? 'text-green-400' : 'text-blue-400'
  const progress = Math.min((answerCount / qcount) * 100, 100)
  const mins = String(Math.floor(elapsed / 60)).padStart(2, '0')
  const secs = String(elapsed % 60).padStart(2, '0')

  return (
    <div className="max-w-2xl mx-auto animate-fade-up">
      {/* Header */}
      <div className="flex items-center justify-between mb-4">
        <div className="flex items-center gap-3">
          <div className="w-9 h-9 rounded-full bg-blue-500/20 border border-blue-500/30 flex items-center justify-center text-blue-400 text-sm font-mono font-medium">
            AI
          </div>
          <div>
            <p className="text-sm font-medium text-white">Alex — AI Interviewer</p>
            <p className="text-xs text-white/30 flex items-center gap-1.5">
              <span className="w-1.5 h-1.5 rounded-full bg-green-400 inline-block" />
              Live · {config.level || 'mid'} level · {config.itype}
            </p>
          </div>
        </div>
        <div className="text-right">
          <p className="text-xs text-white/30 mb-1">
            Q{Math.min(answerCount + 1, qcount)} of {qcount}
          </p>
          <div className="w-32 h-1 bg-white/10 rounded-full overflow-hidden">
            <div className="h-full bg-blue-500 rounded-full transition-all duration-700" style={{ width: `${progress}%` }} />
          </div>
        </div>
      </div>

      {/* Chat window */}
      <div className="glass rounded-2xl overflow-hidden mb-3">
        <div className="h-[380px] overflow-y-auto p-5 flex flex-col gap-4">
          {messages.map((m, i) => (
            <div key={i} className={`flex ${m.role === 'user' ? 'justify-end' : 'justify-start'}`}>
              <div
                className={`max-w-[82%] px-4 py-3 rounded-2xl text-sm leading-relaxed ${
                  m.role === 'interviewer' ? 'rounded-tl-sm' : 'bg-blue-500 text-white rounded-tr-sm'
                }`}
                style={m.role === 'interviewer' ? { background: 'rgba(255,255,255,0.06)', border: '1px solid rgba(255,255,255,0.08)', color: 'rgba(255,255,255,0.85)' } : {}}
              >
                {m.text}
              </div>
            </div>
          ))}

          {typing && (
            <div className="flex justify-start">
              <div className="px-4 py-3 rounded-2xl rounded-tl-sm flex items-center gap-1.5" style={{ background: 'rgba(255,255,255,0.06)', border: '1px solid rgba(255,255,255,0.08)' }}>
                <div className="typing-dot" /><div className="typing-dot" /><div className="typing-dot" />
              </div>
            </div>
          )}
          <div ref={messagesEndRef} />
        </div>
      </div>

      {/* Error with retry */}
      {error && (
        <div className="mb-3 px-4 py-3 rounded-xl flex items-center justify-between text-sm" style={{ background: 'rgba(248,113,113,0.1)', border: '1px solid rgba(248,113,113,0.2)' }}>
          <span className="text-red-300">⚠ {error}</span>
          <button onClick={handleRetry} disabled={retrying} className="text-xs text-red-300 border border-red-400/30 px-3 py-1 rounded-lg hover:bg-red-400/10 transition-all">
            {retrying ? 'Retrying...' : 'Retry'}
          </button>
        </div>
      )}

      {/* Answer input */}
      <div className="flex gap-2 items-end">
        <textarea
          ref={textareaRef}
          className="field-input flex-1 resize-none"
          rows={3}
          placeholder={done ? 'Interview complete!' : waiting ? 'Type your answer...' : 'Waiting for Alex...'}
          value={answer}
          onChange={e => setAnswer(e.target.value)}
          onKeyDown={handleKey}
          disabled={!waiting || done}
        />
        <button
          className="btn-primary flex items-center justify-center w-11 h-11 !p-0 flex-shrink-0"
          onClick={submit}
          disabled={!answer.trim() || !waiting || done}
          aria-label="Send answer"
        >
          <Send size={16} />
        </button>
      </div>

      {/* Footer hints */}
      <div className="flex items-center justify-between mt-2">
        <div className="flex items-center gap-3 text-xs text-white/20">
          {waiting && !done && (
            <>
              <span className="flex items-center gap-1"><Clock size={10} /> {mins}:{secs}</span>
              {wordCount > 0 && (
                <span className={`flex items-center gap-1 ${wordColor}`}>
                  <FileText size={10} /> {wordCount}w — {wordHint}
                </span>
              )}
            </>
          )}
        </div>
        <p className="text-xs text-white/20">Enter to send · Shift+Enter for new line</p>
      </div>
    </div>
  )
}