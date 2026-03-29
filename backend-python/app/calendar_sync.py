"""
Google Calendar Sync — Service Account with Domain-Wide Delegation
Reads executive calendars that ujj.nath@mykaarma.com has 'See all event details' access to.
"""
import os
from datetime import datetime, date, timedelta, timezone
from typing import Optional
from loguru import logger

from google.oauth2 import service_account
from googleapiclient.discovery import build
from googleapiclient.errors import HttpError

from sqlalchemy.orm import Session
from app.database import Executive, CalendarEvent, SyncLog, SessionLocal
from app.semantic import classify_event, get_destination_hint
from app.config import get_settings

settings = get_settings()

SCOPES = ["https://www.googleapis.com/auth/calendar.readonly"]


def _get_calendar_service(impersonate_email: str):
    """Build a Google Calendar API service client using service account + delegation."""
    credentials = service_account.Credentials.from_service_account_file(
        settings.google_service_account_key_path,
        scopes=SCOPES,
    ).with_subject(impersonate_email)  # Impersonate the delegated account
    return build("calendar", "v3", credentials=credentials, cache_discovery=False)


def _parse_event_date(date_info: dict) -> Optional[date]:
    """Parse Google Calendar event date (all-day or datetime)."""
    if not date_info:
        return None
    if "date" in date_info:
        return date.fromisoformat(date_info["date"])
    if "dateTime" in date_info:
        dt = datetime.fromisoformat(date_info["dateTime"])
        return dt.date()
    return None


def sync_executive_calendar(executive_email: str, db: Session) -> dict:
    """
    Sync one executive's calendar.
    Uses the service account (impersonating delegated_account) to read their calendar.
    The executive must have shared their calendar with 'See all event details' access
    with ujj.nath@mykaarma.com (or the service account directly via DWD).
    """
    exec_record = db.query(Executive).filter(Executive.email.ilike(executive_email)).first()
    if not exec_record:
        logger.warning(f"Executive not found in DB: {executive_email}")
        return {"status": "error", "message": "Executive not found"}

    log = SyncLog(
        executive_id=exec_record.id,
        executive_email=executive_email,
        status="RUNNING",
        started_at=datetime.utcnow(),
    )
    db.add(log)
    db.commit()

    now_utc = datetime.now(timezone.utc)
    time_min = now_utc.isoformat()
    time_max = (now_utc + timedelta(days=settings.calendar_sync_months_ahead * 30)).isoformat()

    created = updated = deleted = found = 0

    try:
        service = _get_calendar_service(settings.google_delegated_account)

        # Request events from the executive's calendar (we have shared 'See all event details')
        events_result = service.events().list(
            calendarId=executive_email,
            timeMin=time_min,
            timeMax=time_max,
            singleEvents=True,
            orderBy="startTime",
            maxResults=500,
        ).execute()

        google_events = events_result.get("items", [])
        found = len(google_events)
        logger.info(f"Found {found} events on {executive_email}'s calendar")

        # Track which google_event_ids we saw (to detect deletions)
        seen_google_ids = set()

        for g_event in google_events:
            event_id = g_event.get("id")
            title    = g_event.get("summary", "")
            desc     = g_event.get("description", "")
            status   = g_event.get("status", "")

            # Skip cancelled events
            if status == "cancelled":
                continue

            event_type = classify_event(title, desc)
            if event_type is None:
                continue  # Not a PTO/Travel/OOO event — ignore

            seen_google_ids.add(event_id)

            start_info = g_event.get("start", {})
            end_info   = g_event.get("end", {})
            start_date = _parse_event_date(start_info)
            end_date   = _parse_event_date(end_info)

            if not start_date or not end_date:
                continue

            # Google Calendar all-day events: end date is exclusive (next day)
            is_all_day = "date" in start_info
            if is_all_day:
                end_date = end_date - timedelta(days=1)

            destination = get_destination_hint(title, desc) if event_type == "TRAVEL" else None

            existing = db.query(CalendarEvent).filter(
                CalendarEvent.google_event_id == event_id
            ).first()

            if existing:
                # Update if changed
                existing.event_title  = title
                existing.event_type   = event_type
                existing.start_date   = start_date
                existing.end_date     = end_date
                existing.all_day      = is_all_day
                existing.destination  = destination
                existing.raw_description = desc[:2000] if desc else None
                existing.synced_at    = datetime.utcnow()
                updated += 1
            else:
                new_event = CalendarEvent(
                    google_event_id  = event_id,
                    executive_id     = exec_record.id,
                    event_title      = title,
                    event_type       = event_type,
                    start_date       = start_date,
                    end_date         = end_date,
                    all_day          = is_all_day,
                    destination      = destination,
                    raw_description  = desc[:2000] if desc else None,
                    google_calendar_id = executive_email,
                    synced_at        = datetime.utcnow(),
                )
                db.add(new_event)
                created += 1

        # Remove events no longer on Google Calendar
        existing_events = db.query(CalendarEvent).filter(
            CalendarEvent.executive_id == exec_record.id,
            CalendarEvent.start_date >= date.today(),
        ).all()

        for ev in existing_events:
            if ev.google_event_id not in seen_google_ids and ev.google_event_id:
                db.delete(ev)
                deleted += 1

        # Update last_synced_at on executive record
        exec_record.last_synced_at = datetime.utcnow()

        log.status       = "SUCCESS"
        log.events_found   = found
        log.events_created = created
        log.events_updated = updated
        log.events_deleted = deleted
        log.completed_at   = datetime.utcnow()
        db.commit()

        logger.success(
            f"Sync complete for {executive_email}: "
            f"+{created} new, ~{updated} updated, -{deleted} removed"
        )
        return {
            "status":  "success",
            "email":   executive_email,
            "created": created,
            "updated": updated,
            "deleted": deleted,
        }

    except HttpError as e:
        error_msg = f"Google Calendar API error for {executive_email}: {e}"
        logger.error(error_msg)
        log.status        = "FAILED"
        log.error_message = str(e)
        log.completed_at  = datetime.utcnow()
        db.commit()
        return {"status": "error", "message": str(e)}

    except Exception as e:
        error_msg = f"Unexpected error syncing {executive_email}: {e}"
        logger.error(error_msg)
        log.status        = "FAILED"
        log.error_message = str(e)
        log.completed_at  = datetime.utcnow()
        db.commit()
        return {"status": "error", "message": str(e)}


def sync_all_executives() -> list[dict]:
    """Sync all active executives concurrently."""
    db = SessionLocal()
    try:
        executives = db.query(Executive).filter(Executive.is_active == True).order_by(
            Executive.display_order
        ).all()

        results = []
        for exec_record in executives:
            result = sync_executive_calendar(exec_record.email, db)
            results.append(result)

        return results
    finally:
        db.close()
