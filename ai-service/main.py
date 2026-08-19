from fastapi import FastAPI, HTTPException
from fastapi.middleware.cors import CORSMiddleware
from pydantic import BaseModel
from typing import List, Optional
from matching import find_matches, MatchScore
import logging

app = FastAPI(
    title="Campus Lost & Found AI Service",
    description="AI-powered matching service for lost and found items",
    version="1.0.0"
)

# CORS middleware
app.add_middleware(
    CORSMiddleware,
    allow_origins=["*"],
    allow_credentials=True,
    allow_methods=["*"],
    allow_headers=["*"],
)

logging.basicConfig(level=logging.INFO)
logger = logging.getLogger(__name__)


class ItemData(BaseModel):
    """Lost or Found item data for matching"""
    id: str
    category: str
    color: Optional[str] = None
    brand: Optional[str] = None
    description: str
    location: str
    date: str
    type: str  # "lost" or "found"


class MatchRequest(BaseModel):
    """Request to find matches for an item"""
    item: ItemData
    candidates: List[ItemData]
    threshold: Optional[float] = 0.5


class MatchResponse(BaseModel):
    """Response with matched items"""
    item_id: str
    matches: List[MatchScore]
    total_candidates: int


@app.get("/health")
async def health_check():
    """Health check endpoint"""
    return {"status": "healthy", "service": "ai-matching-service"}


@app.post("/api/matches/find", response_model=MatchResponse)
async def find_item_matches(request: MatchRequest) -> MatchResponse:
    """
    Find matches for a lost/found item.
    
    Takes an item and a list of candidate items, returns scored matches.
    Uses category, color, brand, description, location, and date similarity.
    """
    try:
        logger.info(f"Finding matches for item: {request.item.id}")
        
        matches = find_matches(
            item=request.item,
            candidates=request.candidates,
            threshold=request.threshold
        )
        
        logger.info(f"Found {len(matches)} matches for item {request.item.id}")
        
        return MatchResponse(
            item_id=request.item.id,
            matches=matches,
            total_candidates=len(request.candidates)
        )
    except Exception as e:
        logger.error(f"Error finding matches: {str(e)}")
        raise HTTPException(status_code=500, detail=str(e))


@app.post("/api/matches/batch", response_model=List[MatchResponse])
async def batch_find_matches(requests: List[MatchRequest]) -> List[MatchResponse]:
    """
    Batch process multiple match requests.
    """
    try:
        results = []
        for request in requests:
            matches = find_matches(
                item=request.item,
                candidates=request.candidates,
                threshold=request.threshold
            )
            results.append(MatchResponse(
                item_id=request.item.id,
                matches=matches,
                total_candidates=len(request.candidates)
            ))
        return results
    except Exception as e:
        logger.error(f"Error in batch matching: {str(e)}")
        raise HTTPException(status_code=500, detail=str(e))


if __name__ == "__main__":
    import uvicorn
    uvicorn.run(app, host="0.0.0.0", port=8000)
