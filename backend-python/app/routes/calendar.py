from fastapi import APIRouter, Depends, HTTPException, BackgroundTasks
from sqlalchemy.orm import Session
from app.database import get_db
from app.calendar_sync import sync_all_executives, sync_executive_calendar

router = APIRouter(prefix="/calendar", tags=["Calendar Sync"])


@router.post("/sync/all")
async def sync_all(background_tasks: BackgroundTasks):
    """Trigger a full sync of all active executive calendars (runs in background)."""
    background_tasks.add_task(sync_all_executives)
    return {"message": "Full calendar sync started in background"}


@router.post("/sync/executive/{email}")
async def sync_one(email: str, background_tasks: BackgroundTasks, db: Session = Depends(get_db)):
    """Trigger sync for a single executive by email."""
    background_tasks.add_task(sync_executive_calendar, email, db)
    return {"message": f"Sync started for {email}"}


@router.get("/sync/status")
async def sync_status(db: Session = Depends(get_db)):
    """Get sync status for all executives (last_synced_at)."""
    from app.database import Executive
    executives = db.query(Executive).filter(Executive.is_active == True).all()
    return [
        {
            "email":        e.email,
            "name":         e.name,
            "lastSyncedAt": e.last_synced_at.isoformat() if e.last_synced_at else None,
        }
        for e in executives
    ]
