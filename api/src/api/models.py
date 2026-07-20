"""Pydantic models for ModuOps Xchange data."""

from pydantic import BaseModel, Field
from typing import Optional


class CarType(BaseModel):
    """Rolling stock type definition."""

    id: str
    code: Optional[str] = None
    short: str
    description: str
    class_: str = Field(alias="class")
    era: Optional[str] = None
    length: int
    max: Optional[int] = None
    remarks: Optional[str] = None

    model_config = {"populate_by_name": True}


class Spot(BaseModel):
    """Loading/unloading spot within a module."""

    id: str
    moduleId: str
    track: int
    spot: str
    length: int
    direction: str
    isYard: Optional[bool] = None
    active: bool | int = True
    used: int = 0


class Consignee(BaseModel):
    """Freight destination/receiving party."""

    id: str
    moduleId: str
    name: str
    remarks: Optional[str] = None


class WorkOrder(BaseModel):
    """Work assignment for freight car movement."""

    id: str
    moduleId: str
    spotId: str
    consigneeId: str
    carId: str
    direction: str
    spot: str
    track: int
    cpw: int  # cars per week
    active: bool | int = True


class Module(BaseModel):
    """Module/yard/facility definition."""

    id: str
    name: str
    short_name: Optional[str] = None
    owner: str
    ownerId: Optional[str] = None
    city: Optional[str] = None
    state: Optional[str] = None
    size: Optional[str] = None
    description: Optional[str] = None
    remarks: Optional[str] = None
    isYard: Optional[bool] = None
    passing: Optional[str] = None
    organizationId: Optional[str] = None


class ModuleFile(BaseModel):
    """Complete module file with all associated data."""

    module: Module
    workorder: list[WorkOrder] = []
    carType: list[CarType] = []
    consignee: list[Consignee] = []
    spot: list[Spot] = []

    # Metadata added during processing (not in original JSON)
    file_path: Optional[str] = None
    region: Optional[str] = None


class ModuleListItem(BaseModel):
    """Lightweight module representation for listings."""

    id: str
    name: str
    short_name: Optional[str] = None
    owner: str
    city: Optional[str] = None
    state: Optional[str] = None
    region: str
    file_path: str
    consignee_count: int
    spot_count: int
    workorder_count: int
    cartype_count: int


class RegionInfo(BaseModel):
    """Information about a geographic region."""

    path: str
    name: str
    module_count: int
    subregions: list[str] = []
