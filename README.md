# 🔍 Multi-Agent Research Machine

> *You type a topic. Four AI agents argue about it, scrape the internet, write a report, then tear each other apart. You get the receipts.*

---

```
 ┌─────────────────────────────────────────────────────────┐
 │                                                         │
 │   USER: "quantum computing"                             │
 │           │                                             │
 │           ▼                                             │
 │   🕵️  SEARCH AGENT  ──► Tavily blasts the web          │
 │           │                                             │
 │           ▼                                             │
 │   📖  READER AGENT  ──► Picks the juiciest URL,        │
 │           │              scrapes it like a raccoon      │
 │           ▼                                             │
 │   ✍️  WRITER AGENT  ──► Turns chaos into a report      │
 │           │                                             │
 │           ▼                                             │
 │   🔥  CRITIC AGENT  ──► Rates it, roasts it, done      │
 │                                                         │
 └─────────────────────────────────────────────────────────┘
```

---

## What Is This?

A **4-agent sequential research pipeline** that takes your topic and:

1. **Searches** the live web via Tavily
2. **Reads** the most relevant page (actually scrapes it, no hallucinations)
3. **Writes** a structured report — intro, findings, conclusion, sources
4. **Critiques** its own output with a score, strengths, and brutal honesty

Backed by a **FastAPI streaming backend** and a **React + Tailwind frontend** so you can watch it work in real time.

---

## Stack

| Layer | Tech |
|---|---|
| LLM | Groq (`llama-3.1-8b-instant`) — fast as hell |
| Agent framework | LangChain |
| Search | Tavily API |
| Scraping | `requests` + `BeautifulSoup` |
| Backend | FastAPI + SSE streaming |
| Frontend | React + Vite + Tailwind |

---

## Project Layout

```
Multi_agent_search/
├── agents.py        # The 4 agents & chains (search, reader, writer, critic)
├── tools.py         # web_search() + scrape_url() — the actual hands
├── pipeline.py      # CLI runner — runs the whole thing in your terminal
├── server.py        # FastAPI backend with SSE streaming
├── frontend/        # React UI — watch agents work live
└── requirements.txt
```

---

## Quickstart

**1. Clone & set up the environment**

```bash
git clone <your-repo-url>
cd Multi_agent_search
python -m venv ai
source ai/Scripts/activate   # Windows: ai\Scripts\activate
pip install -r requirements.txt
```

**2. Add your API keys**

Create a `.env` file:

```env
GROQ_API_KEY=your_groq_key_here
TAVILY_API_KEY=your_tavily_key_here
```

**3a. Run it in the terminal**

```bash
python pipeline.py
# Enter research topic: the fall of the roman empire
```

**3b. Run it with the full UI**

```bash
# Terminal 1 — backend
uvicorn server:app --reload --port 8000

# Terminal 2 — frontend
cd frontend
npm install
npm run dev
```

Then open `http://localhost:5173`, type a topic, and watch your four AI minions go to work.

---

## How the Pipeline Works

```
pipeline.py
    │
    ├── Step 1 ── web_search(topic)
    │              Tavily fetches top 5 results → titles, URLs, snippets
    │
    ├── Step 2 ── reader_agent.invoke(search_results)
    │              Llama picks the best URL → scrape_url() → raw page text
    │
    ├── Step 3 ── writer_chain.invoke(topic + all_research)
    │              Llama writes: Intro → Key Findings → Conclusion → Sources
    │
    └── Step 4 ── critic_chain.invoke(report)
                   Llama scores it /10, lists strengths, calls out the BS
```

The backend (`server.py`) streams each step as an SSE event so the frontend can show progress in real time — no waiting for the full thing to finish.

---

## Example Output

```
Topic: "why do cats knock things off tables"

REPORT ━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━
Introduction: Cats exhibit a fascinating behavior...
Key Findings:
  - Instinct: cats test object stability before touching prey
  - Attention-seeking: it works on you every time
  - Play drive: moving objects are irresistible triggers
Conclusion: Your cat isn't evil. Probably.
Sources: [zoology.org/cats, petmd.com/behavior/...]

CRITIC ━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━
Score: 7/10
Strengths: - Well-structured  - Cites actual sources
Weaknesses: - Conclusion could be more specific
Verdict: Solid first pass, needs more scientific depth.
```

---

## Agents in Detail

### Search Agent
Uses Tavily to hit the live web. Returns top 5 results with title, URL, and a 300-char snippet. No knowledge cutoff, no vibes.

### Reader Agent
Gets the search results, picks the single best URL using the LLM's judgment, then calls `scrape_url()` to pull raw text (up to 3000 chars). Scripts, styles, nav, and footers are stripped — clean content only.

### Writer Chain
An LCEL chain (not a full agent — no tools needed). Prompt forces a structured report: introduction, minimum 3 key findings, conclusion, and a sources list. Professional tone.

### Critic Chain
Another LCEL chain. Gets the report, outputs exactly: `Score: X/10`, `Strengths`, `Areas to Improve`, `One line verdict`. No fluff.

---

## Tips

- **Slow responses?** Groq's free tier is fast but rate-limited. If you're hitting limits, add a sleep between steps or swap in a different model.
- **Scrape fails?** Some sites block bots. The reader agent will return an error string — the writer still runs with the search snippets.
- **Want more depth?** Bump `max_results=5` in `tools.py` and have the reader agent visit multiple URLs.

---

## License

MIT. Take it, break it, make it better.

---

*Built because Google was too slow and ChatGPT kept making things up.*
