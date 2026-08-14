import json
from typing import TypedDict

from dotenv import load_dotenv
from langchain_core.messages import HumanMessage
from langchain_groq import ChatGroq
from langgraph.graph import END, StateGraph

load_dotenv()


class ComplaintState(TypedDict):
    complaint_text: str
    ai_summary: str
    severity: str
    priority: str
    risk_assessment: str


llm = ChatGroq(
    model="llama-3.3-70b-versatile",
    temperature=0,
)


def analyze_complaint(state: ComplaintState) -> ComplaintState:
    prompt = f"""
You are an AI assistant for a pharmaceutical Customer Complaint Management System.

Analyze this customer complaint:

{state["complaint_text"]}

Return ONLY valid JSON. Do not use markdown or code fences.

Use exactly these four keys:

{{
  "summary": "short complaint summary",
  "severity": "Low, Medium, High, or Critical",
  "priority": "Low, Medium, High, or Critical",
  "risk_assessment": "short risk assessment"
}}

Rules:
- Consider patient safety and product quality.
- Consider packaging, manufacturing, batch, and regulatory concerns when relevant.
- Do not invent facts.
- Severity and priority must contain only one of:
  Low, Medium, High, Critical
"""

    response = llm.invoke([HumanMessage(content=prompt)])

    raw_output = response.content.strip()

    if raw_output.startswith("```"):
        raw_output = raw_output.replace("```json", "").replace("```", "").strip()

    analysis = json.loads(raw_output)

    state["ai_summary"] = analysis["summary"]
    state["severity"] = analysis["severity"]
    state["priority"] = analysis["priority"]
    state["risk_assessment"] = analysis["risk_assessment"]

    return state


def build_complaint_graph():
    graph = StateGraph(ComplaintState)

    graph.add_node("analyze_complaint", analyze_complaint)

    graph.set_entry_point("analyze_complaint")
    graph.add_edge("analyze_complaint", END)

    return graph.compile()


complaint_graph = build_complaint_graph()