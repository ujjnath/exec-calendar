from fastapi import APIRouter, Depends, HTTPException
from pydantic import BaseModel
from sqlalchemy.orm import Session
from app.database import get_db
from app import agent as agent_module

router = APIRouter(prefix="/agent", tags=["AI Agent"])


class QueryRequest(BaseModel):
    question: str


@router.post("/query")
async def query_agent(req: QueryRequest, db: Session = Depends(get_db)):
    """Ask the AI agent a natural language question about executive availability."""
    if not req.question or len(req.question.strip()) < 3:
        raise HTTPException(status_code=400, detail="Question is too short")
    return await agent_module.answer_question(req.question.strip(), db)


@router.get("/summary/week")
async def weekly_summary(db: Session = Depends(get_db)):
    """Get an AI-generated summary of this week's executive availability."""
    return await agent_module.get_weekly_summary(db)
