# 🎯 AI Pitch Coach

> Practice job interviews with an AI interviewer. Get scored, get better.

![Tech Stack](https://img.shields.io/badge/React-18-61DAFB?logo=react&logoColor=white)
![Vite](https://img.shields.io/badge/Vite-5-646CFF?logo=vite&logoColor=white)
![Gemini API](https://img.shields.io/badge/Gemini-1.5_Flash-blue?logo=google)
![Deployed on Vercel](https://img.shields.io/badge/Deployed-Vercel-black?logo=vercel)

## What it does

AI Pitch Coach simulates a real job interview end-to-end:

1. **Setup** — paste a job description and your background, pick interview type and length
2. **Interview** — AI interviewer (Alex) asks targeted questions one by one in a live chat
3. **Score Report** — get a scored breakdown across Relevance, Clarity, Confidence, and Depth — with per-question feedback and actionable tips

## AI Concepts Covered

- **Multi-turn agentic conversation** — full session history passed on every API call
- **Structured output parsing** — LLM returns scored JSON, rendered as a live dashboard
- **Dynamic system prompts** — interviewer persona adapts to the job description and background
- **Role-based prompting** — separate system prompts for interviewing vs scoring phases

## Tech Stack

| Layer | Tech |
|---|---|
| Frontend | React 18 + Vite |
| Styling | Tailwind CSS |
| AI | Google Gemini 1.5 Flash (free tier) |
| Hosting | Vercel |

## Local Setup

```bash
# 1. Clone the repo
git clone https://github.com/YOUR_USERNAME/ai-pitch-coach.git
cd ai-pitch-coach

# 2. Install dependencies
npm install

# 3. Add your API key
cp .env.example .env
# Edit .env and add your free key from https://aistudio.google.com/app/apikey
# VITE_GEMINI_API_KEY=your_key

# 4. Run locally
npm run dev
```

## Deploy to Vercel

```bash
# Install Vercel CLI
npm i -g vercel

# Deploy
vercel

# Set your env var in Vercel dashboard:
# VITE_GEMINI_API_KEY = your_key
```

Or connect your GitHub repo directly at [vercel.com](https://vercel.com) for auto-deploys on every push.

## Project Structure

```
src/
├── components/
│   ├── SetupScreen.jsx      # Job description + background form
│   ├── InterviewScreen.jsx  # Live chat with AI interviewer
│   └── ScoreScreen.jsx      # Score report + per-question feedback
├── lib/
│   └── claude.js            # API calls + system prompt builders
├── App.jsx                  # Screen orchestration + state
├── main.jsx
└── index.css
```

## License

MIT
