"""Module browsing and retrieval endpoints."""

from fastapi import APIRouter, HTTPException, Query
from typing import Optional

from api.models import ModuleFile, ModuleListItem, RegionInfo
from api.data_loader import (
    get_module_list_items,
    get_module_by_id,
    get_modules_by_region,
    get_regions,
)

router = APIRouter(prefix="/modules", tags=["modules"])


@router.get("", response_model=list[ModuleListItem])
async def list_modules(
    region: Optional[str] = Query(None, description="Filter by region path"),
    owner: Optional[str] = Query(None, description="Filter by owner name (partial match)"),
    state: Optional[str] = Query(None, description="Filter by state (partial match)"),
    limit: int = Query(100, le=500, description="Maximum results to return"),
    offset: int = Query(0, ge=0, description="Number of results to skip"),
) -> list[ModuleListItem]:
    """
    List all modules with optional filtering.

    Returns a lightweight list of modules suitable for browsing.
    Use filters to narrow down results by region, owner, or state.
    """
    modules = get_module_list_items()

    # Apply filters
    if region:
        modules = [m for m in modules if m.region.lower().startswith(region.lower())]
    if owner:
        modules = [m for m in modules if owner.lower() in m.owner.lower()]
    if state:
        modules = [m for m in modules if m.state and state.lower() in m.state.lower()]

    # Sort by name
    modules.sort(key=lambda m: m.name)

    return modules[offset : offset + limit]


@router.get("/regions", response_model=list[RegionInfo])
async def list_regions() -> list[RegionInfo]:
    """
    List all geographic regions with module counts.

    Returns the hierarchical region structure for navigation.
    """
    return get_regions()


@router.get("/by-region/{region_path:path}", response_model=list[ModuleListItem])
async def get_modules_in_region(region_path: str) -> list[ModuleListItem]:
    """
    Get all modules in a specific geographic region.

    The region_path should match the directory structure
    (e.g., "americas/north-america/united-states/free-mo").
    """
    modules = get_modules_by_region(region_path)
    if not modules:
        # Check if region exists but has no direct modules
        all_modules = get_module_list_items()
        region_exists = any(
            m.region.lower().startswith(region_path.lower()) for m in all_modules
        )
        if not region_exists:
            raise HTTPException(status_code=404, detail=f"Region not found: {region_path}")

    return modules


@router.get("/{module_id}", response_model=ModuleFile)
async def get_module(module_id: str) -> ModuleFile:
    """
    Get full module details by ID.

    Returns the complete module data including all consignees,
    spots, car types, and work orders.
    """
    module = get_module_by_id(module_id)
    if not module:
        raise HTTPException(status_code=404, detail=f"Module not found: {module_id}")
    return module
