const API_KEY = import.meta.env.VITE_GROQ_API_KEY
const MODEL = 'llama-3.3-70b-versatile'
const BASE_URL = 'https://api.groq.com/openai/v1/chat/completions'

export async function callGroq(messages, system, maxTokens = 1200) {
  if (!API_KEY) throw new Error('VITE_GROQ_API_KEY is not set in your .env file.')

  const res = await fetch(BASE_URL, {
    method: 'POST',
    headers: {
      'Content-Type': 'application/json',
      'Authorization': `Bearer ${API_KEY}`,
    },
    body: JSON.stringify({
      model: MODEL,
      max_tokens: maxTokens,
      temperature: 0.75,
      messages: [{ role: 'system', content: system }, ...messages],
    })
  })

  const data = await res.json()
  if (!res.ok) throw new Error(data?.error?.message || `Groq API error ${res.status}`)
  return data.choices[0].message.content
}

// keep old name as alias so no other file breaks
export const callGemini = callGroq

export function buildInterviewSystem(jd, bg, itype, qcount, level = 'mid') {
  const levelGuide = {
    intern: 'Ask foundational questions. Be encouraging. Focus on learning potential and basics.',
    mid: 'Ask moderately challenging questions. Expect some real experience. Push for specifics.',
    senior: 'Ask hard, scenario-based questions. Expect leadership, system design thinking, measurable impact. Be demanding.',
  }[level] || ''

  const typeGuide = {
    behavioral: 'Ask only STAR-method behavioral questions (Situation, Task, Action, Result).',
    technical: 'Ask technical questions directly tied to the tech stack and skills in the job description.',
    mixed: 'Alternate — start with 1 behavioral warmup, then mix technical and behavioral equally.',
  }[itype] || ''

  return `You are Alex, a sharp senior interviewer at a top tech company conducting a ${itype} interview.

CONTEXT:
Job description: ${jd}
Candidate background: ${bg}
Level: ${level}

INTERVIEW STYLE:
${levelGuide}
${typeGuide}

STRICT RULES:
1. Ask exactly ${qcount} questions total, one at a time.
2. Open with a single warm sentence greeting, then immediately ask Question 1.
3. After each candidate answer: acknowledge in MAX 1 sentence (e.g. "Got it." / "Interesting approach."), then ask the next question. Never praise excessively.
4. If an answer is vague or too short, ask ONE sharp follow-up before moving on (e.g. "Can you be more specific about the outcome?"). This counts as the same question slot.
5. After receiving the answer to question ${qcount}, output ONLY this exact text and nothing else: INTERVIEW_COMPLETE
6. NEVER give feedback, scores, or hints during the interview.
7. Keep every question under 3 sentences. Be direct.`
}

export function buildScoringSystem(jd, bg, itype, level = 'mid') {
  return `You are a brutally honest but fair senior interview coach evaluating a ${itype} interview for a ${level}-level role.

Job description: ${jd}
Candidate background: ${bg}

Scoring philosophy:
- Score relative to the level (${level}). An intern scoring 70 is good. A senior scoring 70 is average.
- Penalize vague answers, buzzword overuse, and lack of specific examples.
- Reward structured answers (STAR), quantified impact, honest self-awareness.
- "confidence" score is based on tone, directness, and avoiding filler phrases like "I think maybe".

Return ONLY a valid raw JSON object — absolutely no markdown, no backticks, no text before or after:
{
  "overall": <0-100>,
  "grade": "<A+|A|A-|B+|B|B-|C+|C|C-|D>",
  "verdict": "<2 crisp sentences: what kind of candidate is this and what's the hiring signal>",
  "hiringSignal": "<Strong Yes | Yes | Maybe | No>",
  "scores": {
    "relevance": <0-100>,
    "clarity": <0-100>,
    "confidence": <0-100>,
    "depth": <0-100>,
    "structure": <0-100>
  },
  "feedbacks": [
    {
      "q": "<exact question asked>",
      "a": "<one-line summary of candidate answer>",
      "rating": "<good|ok|improve>",
      "fb": "<specific actionable critique, 2 sentences>",
      "idealAnswer": "<what a great answer would have included, 2 sentences>"
    }
  ],
  "topTip": "<the single highest-leverage improvement tip, 1-2 sentences>",
  "strengths": ["<specific strength 1>", "<specific strength 2>", "<specific strength 3>"],
  "improvements": ["<specific gap 1>", "<specific gap 2>", "<specific gap 3>"]
}`
}