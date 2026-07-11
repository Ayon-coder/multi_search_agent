from fastapi import FastAPI
from fastapi.responses import StreamingResponse
from fastapi.middleware.cors import CORSMiddleware
from pydantic import BaseModel
import json, asyncio, queue, threading, traceback

app = FastAPI(title="Multi-Agent Research API")

app.add_middleware(
    CORSMiddleware,
    allow_origins=["http://localhost:5173", "http://127.0.0.1:5173"],
    allow_credentials=True,
    allow_methods=["*"],
    allow_headers=["*"],
)


class ResearchRequest(BaseModel):
    topic: str


def _run_pipeline(topic: str, q: "queue.Queue[str | None]") -> None:
    try:
        from agents import build_reader_agent, writer_chain, critic_chain
        from tools import web_search

        state: dict = {}

        # ── Step 1: Search ──────────────────────────────────────
        q.put(json.dumps({
            "type": "step_start", "step": 1,
            "agent": "Search Agent",
            "message": "Scanning the web for reliable information…",
        }))
        state["search_results"] = web_search.invoke(topic)
        q.put(json.dumps({"type": "step_done", "step": 1, "data": state["search_results"][:600]}))

        # ── Step 2: Reader ──────────────────────────────────────
        q.put(json.dumps({
            "type": "step_start", "step": 2,
            "agent": "Reader Agent",
            "message": "Extracting deep content from the most relevant source…",
        }))
        reader_agent = build_reader_agent()
        res = reader_agent.invoke({
            "messages": [("user",
                f"""Topic: {topic}

Search Results:
{state['search_results']}

You are a research assistant.

You have access to ONE tool:

scrape_url(url)

The search results above contain URLs.

Your job is:

1. Select the BEST URL.
2. You MUST call the scrape_url tool.
3. Pass the chosen URL exactly as it appears.
4. Return ONLY the scraped content.
5. Do not answer from your own knowledge.
6. Do not say you cannot find a URL unless none are present.
"""
            )]
        })
        state["reader_result"] = res["messages"][-1].content
        q.put(json.dumps({"type": "step_done", "step": 2, "data": state["reader_result"][:600]}))

        # ── Step 3: Writer ──────────────────────────────────────
        q.put(json.dumps({
            "type": "step_start", "step": 3,
            "agent": "Writer Agent",
            "message": "Synthesising research into a structured report…",
        }))
        research_combined = (
            f"SEARCH RESULT:\n{state['search_results']}\n\n"
            f"DETAILED SCRAPE CONTENT:\n{state['reader_result']}"
        )
        state["report"] = writer_chain.invoke({"topic": topic, "research": research_combined})
        q.put(json.dumps({"type": "step_done", "step": 3, "data": state["report"][:600]}))

        # ── Step 4: Critic ──────────────────────────────────────
        q.put(json.dumps({
            "type": "step_start", "step": 4,
            "agent": "Critic Agent",
            "message": "Evaluating report quality and providing feedback…",
        }))
        state["Feedback"] = critic_chain.invoke({"report": state["report"]})
        q.put(json.dumps({"type": "step_done", "step": 4, "data": state["Feedback"]}))

        # ── Complete ─────────────────────────────────────────────
        q.put(json.dumps({
            "type": "complete",
            "report": state["report"],
            "feedback": state["Feedback"],
        }))

    except Exception as exc:
        q.put(json.dumps({"type": "error", "message": str(exc), "trace": traceback.format_exc()}))
    finally:
        q.put(None)  # sentinel


@app.post("/api/research")
async def research_stream(req: ResearchRequest):
    topic = req.topic.strip()
    if not topic:
        return {"error": "Topic cannot be empty"}

    q: queue.Queue = queue.Queue()
    threading.Thread(target=_run_pipeline, args=(topic, q), daemon=True).start()

    async def generate():
        yield f"data: {json.dumps({'type': 'start', 'topic': topic})}\n\n"
        while True:
            event = None
            while event is None:
                try:
                    event = q.get_nowait()
                except queue.Empty:
                    await asyncio.sleep(0.05)
            if event is None:
                break
            yield f"data: {event}\n\n"
            parsed = json.loads(event)
            if parsed.get("type") in ("complete", "error"):
                break

    return StreamingResponse(
        generate(),
        media_type="text/event-stream",
        headers={"Cache-Control": "no-cache", "Connection": "keep-alive", "X-Accel-Buffering": "no"},
    )


@app.get("/api/health")
async def health():
    return {"status": "ok"}


if __name__ == "__main__":
    import uvicorn
    uvicorn.run(app, host="0.0.0.0", port=8000)
