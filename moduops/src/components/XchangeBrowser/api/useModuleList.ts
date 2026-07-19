import { useCallback, useEffect, useState } from 'react';
import useDocusaurusContext from '@docusaurus/useDocusaurusContext';
import { createClient } from './client';
import type { ModuleListItem } from './types';

/** Fallback used when Docusaurus config does not supply an API URL. */
const DEFAULT_API_URL = 'http://localhost:8000';

/** Standard async-resource shape returned by the Xchange data hooks. */
export interface UseAsyncResult<T> {
  data: T | null;
  loading: boolean;
  error: unknown;
  refetch: () => void;
}

/**
 * Resolve the Xchange API base URL from Docusaurus `customFields.xchangeApiUrl`,
 * falling back to a local dev server when it is not configured.
 */
function useApiBaseUrl(): string {
  const { siteConfig } = useDocusaurusContext();
  const configured = siteConfig?.customFields?.xchangeApiUrl;
  return typeof configured === 'string' && configured.length > 0
    ? configured
    : DEFAULT_API_URL;
}

/**
 * Fetch the Xchange module list. Returns `{ data, loading, error, refetch }`.
 * Runs once on mount; `refetch()` re-runs the request.
 */
export function useModuleList(): UseAsyncResult<ModuleListItem[]> {
  const baseUrl = useApiBaseUrl();
  const [data, setData] = useState<ModuleListItem[] | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<unknown>(null);

  const load = useCallback(() => {
    let cancelled = false;
    setLoading(true);
    setError(null);

    createClient(baseUrl)
      .fetchModuleList()
      .then((result) => {
        if (cancelled) return;
        setData(result);
      })
      .catch((err) => {
        if (cancelled) return;
        setData(null);
        setError(err);
      })
      .finally(() => {
        if (cancelled) return;
        setLoading(false);
      });

    return () => {
      cancelled = true;
    };
  }, [baseUrl]);

  useEffect(() => load(), [load]);

  const refetch = useCallback(() => {
    load();
  }, [load]);

  return { data, loading, error, refetch };
}
