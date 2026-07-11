from agents import build_reader_agent, writer_chain, critic_chain
from tools import web_search
from rich import print
import json
from pprint import pprint

def run_research_pipeline(topic : str) -> dict:

    state = {}

    # search agent working
    print("\n" + " =" * 50)
    print("Step 1 Search agent is working")
    print("="*50)

    state['snippets'] =json.loads(web_search.invoke(topic))

    # reader agent working 

    print("\n" + " =" * 50)
    print("Step 2 reader agent is scraping")
    print("="*50)

    search_context = json.dumps(state["snippets"], indent=2)

    print(search_context)

    reader_agent = build_reader_agent()
    reader_result = reader_agent.invoke(
    {
        "messages": [
            (
                "user",
                f"""
        Topic: {topic}

        Search Results:
        {search_context}

       You are a research assistant.

        You have access to ONE tool:

        scrape_url(url)

        The search results below contain URLs.

        Your job is:

        1. Select the BEST URL.
        2. You MUST call the scrape_url tool.
        3. Pass the chosen URL exactly as it appears.
        4. Return ONLY the scraped content.
        5. Do not answer from your own knowledge.
        6. Do not say you cannot find a URL unless none are present.
        """
                    )
                ]
            }
        )
    pprint(reader_result)

    state["reader_result"] = reader_result["messages"][-1].content

    print("\n Scrape content \n", state["reader_result"])

    # writer chain

    print("\n" + " =" * 50)
    print("Step 3 writer is drafting the report")
    print("="*50)

    research_combined = (
    f"SEARCH RESULTS:\n{search_context}\n\n"
    f"DETAILED SCRAPE CONTENT:\n{state['reader_result']}"
)

    state["report"] = writer_chain.invoke(
        {
            "topic" : topic,
            "research" : research_combined
        }
    )

    print("\n Final Report\n", state['report'])

    # crtic report

    print("\n" + " =" * 50)
    print("Step 4 crtic is reviewing the report")
    print("="*50)

    state["Feedback"] = critic_chain.invoke(
        {
            "report" : state['report']
        }
    )

    print("\nCritic report is\n", state["Feedback"])
    return state

if __name__ == "__main__":
    topic = input("Enter research topic: ")
    run_research_pipeline(topic)