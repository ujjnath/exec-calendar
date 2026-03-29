"""
Semantic Event Classifier
Classifies Google Calendar event titles into PTO / OOO / TRAVEL / HOLIDAY
Returns None for events that should be ignored.
"""
from typing import Optional

# ── Keyword rules (case-insensitive substring match) ────────────────────────

SEMANTIC_RULES: dict[str, list[str]] = {
    "PTO": [
        "pto", "vacation", "personal day", "time off", "annual leave",
        "day off", "days off", "leave", "parental leave", "maternity",
        "paternity", "sabbatical", "personal time", "personal leave",
        "taking the day", "off today", "taking off",
    ],
    "OOO": [
        "out of office", "ooo", "away", "unavailable", "do not disturb",
        "not available", "offline", "on leave", "absent", "not in",
        "off-site", "working remotely", "working from home",
    ],
    "TRAVEL": [
        "travel", "traveling", "travelling", "trip", "flight", "flying",
        "airport", "offsite", "off-site", "on-site", "onsite",
        "conference", "summit", "meetup", "event", "trade show",
        "workshop", "roadshow", "customer visit", "visiting", "site visit",
    ],
    "HOLIDAY": [
        "holiday", "public holiday", "company holiday", "bank holiday",
        "federal holiday", "national holiday", "christmas", "thanksgiving",
        "new year", "independence day", "memorial day", "labor day",
        "presidents day", "mlk day", "veterans day",
    ],
}

# Priority order — first match wins
PRIORITY = ["HOLIDAY", "PTO", "OOO", "TRAVEL"]

IGNORE_RULES: list[str] = [
    "sleep", "sleeping", "focus", "weekly", "workout", "mykaarma", "myk", "drive"
]


def classify_event(title: str, description: str = "") -> Optional[str]:
    """
    Classify a calendar event by scanning its title (and optionally description).
    Returns the event type string or None if the event should be ignored.
    """
    if not title:
        return None

    combined = (title + " " + (description or "")).lower()

    if any(ignore_word in combined for ignore_word in IGNORE_RULES):
        return None

    for event_type in PRIORITY:
        keywords = SEMANTIC_RULES[event_type]
        if any(kw in combined for kw in keywords):
            return event_type

    return None  # Not a tracked event — ignore it


def get_destination_hint(title: str, description: str = "") -> Optional[str]:
    """
    Try to extract a destination from a travel event title.
    e.g. "Travel to NYC" → "NYC"
         "Offsite - San Francisco" → "San Francisco"
    """
    combined = (title + " " + (description or ""))
    for pattern in ["to ", "in ", "- ", "@ ", ": "]:
        idx = combined.lower().find(pattern)
        if idx != -1:
            remainder = combined[idx + len(pattern):].strip()
            if remainder:
                return remainder.split("\n")[0][:100]
    return None
