from sqlalchemy import create_engine, Column, BigInteger, String, Boolean, Date, DateTime, Time, Text, Integer, ForeignKey
from sqlalchemy.ext.declarative import declarative_base
from sqlalchemy.orm import sessionmaker, relationship
from datetime import datetime
from app.config import get_settings

settings = get_settings()
engine = create_engine(settings.database_url, pool_pre_ping=True)
SessionLocal = sessionmaker(autocommit=False, autoflush=False, bind=engine)
Base = declarative_base()


def get_db():
    db = SessionLocal()
    try:
        yield db
    finally:
        db.close()


# ── SQLAlchemy models (read-only mirrors of Spring Boot schema) ────────────

class Executive(Base):
    __tablename__ = "executives"

    id            = Column(BigInteger, primary_key=True)
    email         = Column(String(255), unique=True, nullable=False)
    name          = Column(String(255))
    title         = Column(String(255))
    department    = Column(String(255))
    is_active     = Column(Boolean, default=True)
    display_order = Column(Integer, default=0)
    last_synced_at = Column(DateTime)
    events        = relationship("CalendarEvent", back_populates="executive")


class CalendarEvent(Base):
    __tablename__ = "calendar_events"

    id               = Column(BigInteger, primary_key=True)
    google_event_id  = Column(String(512), unique=True, nullable=False)
    executive_id     = Column(BigInteger, ForeignKey("executives.id"))
    event_title      = Column(Text)
    event_type       = Column(String(50), nullable=False)
    start_date       = Column(Date, nullable=False)
    end_date         = Column(Date, nullable=False)
    all_day          = Column(Boolean, default=True)
    start_time       = Column(Time)
    end_time         = Column(Time)
    destination      = Column(Text)
    raw_description  = Column(Text)
    google_calendar_id = Column(String(255))
    synced_at        = Column(DateTime, default=datetime.utcnow)
    created_at       = Column(DateTime, default=datetime.utcnow)
    executive        = relationship("Executive", back_populates="events")


class SyncLog(Base):
    __tablename__ = "sync_log"

    id               = Column(BigInteger, primary_key=True)
    executive_id     = Column(BigInteger, ForeignKey("executives.id"))
    executive_email  = Column(String(255))
    events_found     = Column(Integer, default=0)
    events_created   = Column(Integer, default=0)
    events_updated   = Column(Integer, default=0)
    events_deleted   = Column(Integer, default=0)
    status           = Column(String(50), nullable=False)
    error_message    = Column(Text)
    started_at       = Column(DateTime, default=datetime.utcnow)
    completed_at     = Column(DateTime)
