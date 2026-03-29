"""
Claude Sonnet 4.5 AI Agent
Answers natural language questions about executive availability using calendar DB data.
"""
from datetime import date, timedelta
from typing import Optional
import anthropic
from loguru import logger
from sqlalchemy.orm import Session

from app.database import CalendarEvent, Executive
from app.config import get_settings

settings = get_settings()
client = anthropic.Anthropic(api_key=settings.anthropic_api_key)

SYSTEM_PROMPT = """You are a helpful, concise executive calendar assistant for myKaarma.
You have access to the PTO, travel, and out-of-office schedules of the senior leadership team.

Your job:
- Answer questions about executive availability clearly and accurately
- Base your answers ONLY on the calendar data provided — never fabricate information
- Be concise and professional (1-3 sentences unless a list is more helpful)
- When someone is available with no events, say they are "available" not "no events found"
- If asked about multiple executives, summarize clearly
- You cannot see meeting invites — only PTO, OOO, Travel, and Holiday events

Event types:
- PTO: Paid time off / vacation (not in office)
- OOO: Out of office (unavailable, may or may not be traveling)
- TRAVEL: Business travel (may be available by phone/email)
- HOLIDAY: Company holiday (everyone typically out)
"""


def _build_calendar_context(events: list[CalendarEvent], executives: list[Executive]) -> str:
    """Format DB events into a structured text context for Claude."""
    if not events:
        return "No PTO, travel, or OOO events found in the requested period. All executives appear to be available."

    lines = ["Current executive schedule (only PTO/OOO/Travel/Holiday events shown):"]

    # Group by executive
    exec_events: dict[str, list] = {}
    exec_map = {e.id: e.name for e in executives}

    for event in events:
        exec_name = exec_map.get(event.executive_id, f"Executive {event.executive_id}")
        if exec_name not in exec_events:
            exec_events[exec_name] = []
        exec_events[exec_name].append(event)

    for name, evs in sorted(exec_events.items()):
        lines.append(f"\n{name}:")
        for ev in sorted(evs, key=lambda x: x.start_date):
            if ev.start_date == ev.end_date:
                date_str = ev.start_date.strftime("%B %d, %Y")
            else:
                date_str = f"{ev.start_date.strftime('%B %d')} – {ev.end_date.strftime('%B %d, %Y')}"

            detail = f"  • {ev.event_type} ({date_str}): {ev.event_title or ev.event_type}"
            if ev.destination:
                detail += f" — destination: {ev.destination}"
            lines.append(detail)

    return "\n".join(lines)


async def answer_question(question: str, db: Session) -> dict:
    """
    Main agent entry point.
    Fetches relevant calendar data from DB and asks Claude to answer the question.
    """
    logger.info(f"Agent query: {question}")

    # Fetch context: next 3 months of events
    today = date.today()
    future = today + timedelta(days=90)

    events = db.query(CalendarEvent).join(Executive).filter(
        Executive.is_active == True,
        CalendarEvent.end_date >= today,
        CalendarEvent.start_date <= future,
    ).order_by(CalendarEvent.start_date).all()

    executives = db.query(Executive).filter(Executive.is_active == True).all()

    context = _build_calendar_context(events, executives)

    try:
        response = client.messages.create(
            model="claude-sonnet-4-5",
            max_tokens=1024,
            system=SYSTEM_PROMPT,
            messages=[
                {
                    "role": "user",
                    "content": f"""Calendar data:\n{context}\n\nQuestion: {question}"""
                }
            ],
        )

        answer = response.content[0].text
        logger.info(f"Agent response: {answer[:100]}...")

        # Serialize events for frontend
        event_data = [
            {
                "id":            ev.id,
                "executiveName": next(
                    (e.name for e in executives if e.id == ev.executive_id), "Unknown"
                ),
                "eventType":    ev.event_type,
                "eventTitle":   ev.event_title,
                "startDate":    ev.start_date.isoformat(),
                "endDate":      ev.end_date.isoformat(),
                "destination":  ev.destination,
            }
            for ev in events
        ]

        return {
            "question": question,
            "answer":   answer,
            "events":   event_data,
            "model":    "claude-sonnet-4-5",
        }

    except anthropic.APIError as e:
        logger.error(f"Anthropic API error: {e}")
        return {
            "question": question,
            "answer":   "I'm having trouble connecting to the AI service. Please try again.",
            "events":   [],
            "error":    str(e),
        }


async def get_weekly_summary(db: Session) -> dict:
    """Generate a natural-language summary of this week's executive availability."""
    today = date.today()
    week_end = today + timedelta(days=7)

    events = db.query(CalendarEvent).join(Executive).filter(
        Executive.is_active == True,
        CalendarEvent.end_date >= today,
        CalendarEvent.start_date <= week_end,
    ).all()

    executives = db.query(Executive).filter(Executive.is_active == True).all()
    context = _build_calendar_context(events, executives)

    response = client.messages.create(
        model="claude-sonnet-4-5",
        max_tokens=512,
        system=SYSTEM_PROMPT,
        messages=[{
            "role": "user",
            "content": f"Calendar data:\n{context}\n\nPlease give me a brief summary of the executive team's availability for this week."
        }],
    )

    return {
        "summary": response.content[0].text,
        "weekStart": today.isoformat(),
        "weekEnd": week_end.isoformat(),
    }
