"""Data loader for ModuOps Xchange module files."""

import json
import os
from functools import lru_cache
from pathlib import Path
from typing import Optional

from api.models import ModuleFile, ModuleListItem, RegionInfo


def get_data_path() -> Path:
    """Get path to xchange data directory."""
    # Check for bundled data first (Lambda deployment)
    bundled = Path(__file__).parent / "data"
    if bundled.exists():
        return bundled

    # Check environment variable
    env_path = os.getenv("XCHANGE_DATA_PATH")
    if env_path:
        return Path(env_path)

    # Default for local development - clone xchange repo here
    return Path(__file__).parent.parent.parent.parent / ".xchange-data"


@lru_cache(maxsize=1)
def load_all_modules() -> list[ModuleFile]:
    """Load all module files from the data directory."""
    data_path = get_data_path()
    modules: list[ModuleFile] = []

    if not data_path.exists():
        print(f"Warning: Data path does not exist: {data_path}")
        return modules

    def process_directory(dir_path: Path, region_parts: list[str]) -> None:
        """Recursively process directories for JSON files."""
        try:
            items = list(dir_path.iterdir())
        except PermissionError:
            return

        for item in items:
            if item.is_dir() and not item.name.startswith("."):
                # Skip common non-module directories
                if item.name in ("assets", "misc", ".git", "node_modules"):
                    continue
                process_directory(item, region_parts + [item.name])
            elif item.suffix == ".json":
                try:
                    with open(item, "r", encoding="utf-8") as f:
                        data = json.load(f)

                    # Skip if no module data
                    if "module" not in data:
                        continue

                    region = "/".join(region_parts)
                    file_path = str(item.relative_to(data_path))

                    module_file = ModuleFile(
                        module=data.get("module", {}),
                        workorder=data.get("workorder", []),
                        carType=data.get("carType", []),
                        consignee=data.get("consignee", []),
                        spot=data.get("spot", []),
                        file_path=file_path,
                        region=region,
                    )
                    modules.append(module_file)
                except (json.JSONDecodeError, KeyError, ValueError) as e:
                    print(f"Warning: Failed to parse {item}: {e}")

    process_directory(data_path, [])
    return modules


def get_all_modules() -> list[ModuleFile]:
    """Get all loaded modules."""
    return load_all_modules()


def get_module_list_items() -> list[ModuleListItem]:
    """Get lightweight list of all modules."""
    modules = load_all_modules()
    return [
        ModuleListItem(
            id=m.module.id,
            name=m.module.name,
            short_name=m.module.short_name,
            owner=m.module.owner,
            city=m.module.city,
            state=m.module.state,
            region=m.region or "",
            file_path=m.file_path or "",
            consignee_count=len(m.consignee),
            spot_count=len(m.spot),
            workorder_count=len(m.workorder),
            cartype_count=len(m.carType),
        )
        for m in modules
    ]


def get_module_by_id(module_id: str) -> Optional[ModuleFile]:
    """Find a module by its ID."""
    for module in load_all_modules():
        if module.module.id == module_id:
            return module
    return None


def get_modules_by_region(region_path: str) -> list[ModuleListItem]:
    """Get all modules in a specific region."""
    items = get_module_list_items()
    region_lower = region_path.lower()
    return [item for item in items if item.region.lower().startswith(region_lower)]


def get_regions() -> list[RegionInfo]:
    """Get list of all regions with module counts."""
    modules = get_module_list_items()

    # Build region tree
    region_data: dict[str, dict] = {}

    for module in modules:
        if not module.region:
            continue

        parts = module.region.split("/")
        for i in range(len(parts)):
            path = "/".join(parts[: i + 1])
            if path not in region_data:
                region_data[path] = {
                    "path": path,
                    "name": parts[i],
                    "module_count": 0,
                    "subregions": set(),
                }

            # Count modules at this exact level
            if module.region == path:
                region_data[path]["module_count"] += 1

            # Track subregions
            if i + 1 < len(parts):
                subpath = "/".join(parts[: i + 2])
                region_data[path]["subregions"].add(subpath)

    return [
        RegionInfo(
            path=data["path"],
            name=data["name"],
            module_count=data["module_count"],
            subregions=sorted(data["subregions"]),
        )
        for data in region_data.values()
    ]


def search_modules(
    query: str,
    region: Optional[str] = None,
    owner: Optional[str] = None,
    state: Optional[str] = None,
    limit: int = 50,
) -> list[ModuleListItem]:
    """Search modules by various criteria."""
    items = get_module_list_items()
    query_lower = query.lower() if query else ""

    results: list[tuple[int, ModuleListItem]] = []

    for item in items:
        # Apply filters
        if region and not item.region.lower().startswith(region.lower()):
            continue
        if owner and owner.lower() not in item.owner.lower():
            continue
        if state and (not item.state or state.lower() not in item.state.lower()):
            continue

        # Calculate relevance score
        score = 0
        if query_lower:
            if query_lower in item.name.lower():
                score += 10
            if query_lower in item.owner.lower():
                score += 5
            if item.city and query_lower in item.city.lower():
                score += 3
            if item.state and query_lower in item.state.lower():
                score += 2
            if query_lower in item.region.lower():
                score += 1

            # Only include if there's a match
            if score == 0:
                continue

        results.append((score, item))

    # Sort by score (descending) if query provided, otherwise by name
    if query_lower:
        results.sort(key=lambda x: (-x[0], x[1].name))
    else:
        results.sort(key=lambda x: x[1].name)

    return [item for _, item in results[:limit]]


def clear_cache() -> None:
    """Clear the module cache (useful for testing)."""
    load_all_modules.cache_clear()
