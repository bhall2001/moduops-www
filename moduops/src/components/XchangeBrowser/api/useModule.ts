import { useCallback, useEffect, useState } from 'react';
import useDocusaurusContext from '@docusaurus/useDocusaurusContext';
import { createClient } from './client';
import type { ModuleFile } from './types';
import type { UseAsyncResult } from './useModuleList';

/** Fallback used when Docusaurus config does not supply an API URL. */
const DEFAULT_API_URL = 'http://localhost:8000';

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
 * Fetch a single Xchange module file by `id`. Returns
 * `{ data, loading, error, refetch }` and refetches automatically whenever `id`
 * changes; `refetch()` re-runs the request for the current id.
 */
export function useModule(id: string): UseAsyncResult<ModuleFile> {
  const baseUrl = useApiBaseUrl();
  const [data, setData] = useState<ModuleFile | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<unknown>(null);

  const load = useCallback(() => {
    let cancelled = false;
    setLoading(true);
    setError(null);

    createClient(baseUrl)
      .fetchModule(id)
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
  }, [baseUrl, id]);

  useEffect(() => load(), [load]);

  const refetch = useCallback(() => {
    load();
  }, [load]);

  return { data, loading, error, refetch };
}
