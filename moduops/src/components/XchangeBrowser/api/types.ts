/**
 * Types for the ModuOps Xchange API data layer.
 *
 * The FastAPI backend returns snake_case JSON for the top-level module list and
 * module-file shapes (short_name, file_path, consignee_count, ...). The frontend
 * components use camelCase interfaces. This module declares both:
 *   - `Api*` interfaces mirror the raw snake_case wire format.
 *   - the exported camelCase interfaces (ModuleListItem, ModuleFile, ...) are what
 *     `client.ts` returns after normalization, so components keep their existing
 *     camelCase shapes.
 */

// --- Raw wire format (snake_case), mirrors api/src/api/models.py ---------------

export interface ApiModuleListItem {
  id: string;
  name: string;
  short_name: string | null;
  owner: string;
  city: string | null;
  state: string | null;
  region: string;
  file_path: string;
  consignee_count: number;
  spot_count: number;
  workorder_count: number;
  cartype_count: number;
}

export interface ApiModule {
  id: string;
  name: string;
  short_name: string | null;
  owner: string;
  city: string | null;
  state: string | null;
  size: string | null;
  description: string | null;
  remarks: string | null;
  isYard: boolean | null;
}

export interface ApiModuleFile {
  module: ApiModule;
  workorder: WorkOrder[];
  carType: CarType[];
  consignee: Consignee[];
  spot: Spot[];
  file_path: string | null;
  region: string | null;
}

// --- Normalized camelCase shapes returned by the client -----------------------

/** Lightweight module representation for listings (camelCase). */
export interface ModuleListItem {
  id: string;
  name: string;
  shortName: string | null;
  owner: string;
  city: string | null;
  state: string | null;
  region: string;
  filePath: string;
  consigneeCount: number;
  spotCount: number;
  workorderCount: number;
  cartypeCount: number;
}

/** Module/yard/facility definition (camelCase). */
export interface Module {
  id: string;
  name: string;
  shortName: string | null;
  owner: string;
  city: string | null;
  state: string | null;
  size: string | null;
  description: string | null;
  remarks: string | null;
  isYard: boolean | null;
}

/**
 * Nested collections (Spot, Consignee, WorkOrder, CarType) are already emitted in
 * camelCase by the API, so they are carried through normalization unchanged.
 */
export interface Spot {
  id: string;
  moduleId: string;
  track: number;
  spot: string;
  length: number;
  direction: string;
  isYard: boolean | null;
  active: boolean | number;
  used: number;
}

export interface Consignee {
  id: string;
  moduleId: string;
  name: string;
  remarks: string | null;
}

export interface WorkOrder {
  id: string;
  moduleId: string;
  spotId: string;
  consigneeId: string;
  carId: string;
  direction: string;
  spot: string;
  track: number;
  cpw: number;
  active: boolean | number;
}

export interface CarType {
  id: string;
  code: string | null;
  short: string;
  description: string;
  class: string;
  era: string | null;
  length: number;
  max?: number | null;
  remarks?: string | null;
}

/** Complete module file with all associated data (camelCase). */
export interface ModuleFile {
  module: Module;
  workorder: WorkOrder[];
  carType: CarType[];
  consignee: Consignee[];
  spot: Spot[];
  filePath: string | null;
  region: string | null;
}

/**
 * Error thrown by the client for non-2xx responses, network failures, and
 * malformed JSON. `status` carries the HTTP status when one is available
 * (0 for transport/parse errors that never produced a status).
 */
export class XchangeApiError extends Error {
  readonly status: number;

  constructor(message: string, status: number, options?: { cause?: unknown }) {
    super(message, options);
    this.name = 'XchangeApiError';
    this.status = status;
    // Preserve prototype chain for `instanceof` under transpiled targets.
    Object.setPrototypeOf(this, XchangeApiError.prototype);
  }
}
