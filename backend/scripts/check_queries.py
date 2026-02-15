import asyncio
import os
import sys
from loguru import logger

# Add backend to path to import config
sys.path.append(os.getcwd())

from app.models.database import async_session
from app.models.schemas import QueryModel
from sqlalchemy import select

async def check_queries():
    async with async_session() as session:
        stmt = select(QueryModel).order_by(QueryModel.id.desc()).limit(5)
        result = await session.execute(stmt)
        queries = result.scalars().all()
        
        for q in queries:
            print(f"ID: {q.id} | Query: {q.query_text} | Status: {q.status} | Step: {q.current_step} | Papers: {q.papers_count}")
            if q.error_message:
                print(f"  Error: {q.error_message}")

if __name__ == "__main__":
    # Ensure backend path is correct
    backend_path = os.path.join(os.getcwd(), "backend")
    if os.path.exists(backend_path) and backend_path not in sys.path:
        sys.path.append(backend_path)
    
    asyncio.run(check_queries())
