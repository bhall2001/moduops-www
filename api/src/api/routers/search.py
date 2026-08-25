"""Search endpoints for modules."""

from fastapi import APIRouter, Query
from typing import Optional

from api.models import ModuleListItem
from api.data_loader import search_modules

router = APIRouter(prefix="/search", tags=["search"])


@router.get("", response_model=list[ModuleListItem])
async def search(
    q: str = Query(..., min_length=2, description="Search query (minimum 2 characters)"),
    region: Optional[str] = Query(None, description="Filter by region path"),
    owner: Optional[str] = Query(None, description="Filter by owner name"),
    state: Optional[str] = Query(None, description="Filter by state"),
    limit: int = Query(50, le=100, description="Maximum results to return"),
) -> list[ModuleListItem]:
    """
    Search modules by various criteria.

    Searches across module name, owner, city, state, and region.
    Results are sorted by relevance score.

    **Search examples:**
    - `q=Boston` - Find modules with "Boston" in name, owner, or location
    - `q=Albany&region=americas` - Search in Americas region only
    - `q=yard&owner=Smith` - Search for yards by specific owner
    """
    return search_modules(
        query=q,
        region=region,
        owner=owner,
        state=state,
        limit=limit,
    )
