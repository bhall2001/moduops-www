/**
 * Typed fetch client for the ModuOps Xchange API.
 *
 * The base URL is injected as a parameter (hooks supply it from Docusaurus
 * context) — this module never reads Docusaurus config directly. Responses are
 * normalized from the API's snake_case wire format to the camelCase shapes the
 * components consume.
 */

import { ModuleFile, ModuleListItem, XchangeApiError } from './types';

/** Convert a single snake_case key to camelCase. */
function snakeToCamelKey(key: string): string {
  return key.replace(/_([a-z0-9])/g, (_, ch: string) => ch.toUpperCase());
}

/**
 * Recursively convert all object keys from snake_case to camelCase. Arrays are
 * mapped element-wise; primitives (including null) are returned as-is. Keys that
 * are already camelCase pass through unchanged.
 */
function normalizeKeys<T>(value: unknown): T {
  if (Array.isArray(value)) {
    return value.map((item) => normalizeKeys(item)) as unknown as T;
  }
  if (value !== null && typeof value === 'object') {
    const out: Record<string, unknown> = {};
    for (const [key, val] of Object.entries(value as Record<string, unknown>)) {
      out[snakeToCamelKey(key)] = normalizeKeys(val);
    }
    return out as T;
  }
  return value as T;
}

/** Strip a single trailing slash so URL joins produce exactly one separator. */
function stripTrailingSlash(url: string): string {
  return url.endsWith('/') ? url.slice(0, -1) : url;
}

async function request<T>(url: string): Promise<T> {
  let response: Response;
  try {
    response = await fetch(url);
  } catch (err) {
    throw new XchangeApiError(`Network request to ${url} failed`, 0, { cause: err });
  }

  if (!response.ok) {
    throw new XchangeApiError(
      `Request to ${url} failed with status ${response.status}`,
      response.status,
    );
  }

  let body: unknown;
  try {
    body = await response.json();
  } catch (err) {
    throw new XchangeApiError(`Failed to parse JSON from ${url}`, response.status, {
      cause: err,
    });
  }

  return normalizeKeys<T>(body);
}

export interface XchangeClient {
  fetchModuleList(): Promise<ModuleListItem[]>;
  fetchModule(id: string): Promise<ModuleFile>;
}

/**
 * Create an Xchange API client bound to `baseUrl` (e.g. "https://api.example.com").
 * A trailing slash on the base is tolerated.
 */
export function createClient(baseUrl: string): XchangeClient {
  const base = stripTrailingSlash(baseUrl);

  return {
    fetchModuleList(): Promise<ModuleListItem[]> {
      // request() normalizes snake_case wire keys to the camelCase shape.
      return request<ModuleListItem[]>(`${base}/modules`);
    },

    fetchModule(id: string): Promise<ModuleFile> {
      return request<ModuleFile>(`${base}/modules/${encodeURIComponent(id)}`);
    },
  };
}
