import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { renderHook, waitFor } from '@testing-library/react';
import type { XchangeClient } from './client';
import type { ModuleFile, ModuleListItem } from './types';

// --- Mock the API client factory --------------------------------------------
// The hooks build a client via createClient(baseUrl). We replace createClient
// with a stub returning a client whose methods we control per-test.
const fetchModuleList = vi.fn();
const fetchModule = vi.fn();
const createClient = vi.fn(
  (_baseUrl: string): XchangeClient =>
    ({ fetchModuleList, fetchModule }) as unknown as XchangeClient,
);

vi.mock('./client', () => ({
  createClient: (baseUrl: string) => createClient(baseUrl),
}));

// --- Stub Docusaurus context ------------------------------------------------
// useDocusaurusContext is aliased to an inert stub under Vitest, so we mock the
// specific module to control siteConfig.customFields.xchangeApiUrl.
const useDocusaurusContext = vi.fn();

vi.mock('@docusaurus/useDocusaurusContext', () => ({
  default: () => useDocusaurusContext(),
}));

// Import AFTER mocks are registered.
import { useModule } from './useModule';
import { useModuleList } from './useModuleList';

const sampleList: ModuleListItem[] = [
  {
    id: 'mod-1',
    name: 'Acme Yard',
    shortName: 'ACME',
    owner: 'Jane Doe',
    city: 'Springfield',
    state: 'IL',
    region: 'americas',
    filePath: 'americas/acme.json',
    consigneeCount: 3,
    spotCount: 7,
    workorderCount: 12,
    cartypeCount: 4,
  },
];

const sampleModule = (id: string): ModuleFile => ({
  module: {
    id,
    name: 'Acme Yard',
    shortName: 'ACME',
    owner: 'Jane Doe',
    city: 'Springfield',
    state: 'IL',
    size: 'L',
    description: null,
    remarks: null,
    isYard: true,
  },
  workorder: [],
  carType: [],
  consignee: [],
  spot: [],
  filePath: `americas/${id}.json`,
  region: 'americas',
});

beforeEach(() => {
  vi.clearAllMocks();
  // Default: config provides an explicit xchangeApiUrl.
  useDocusaurusContext.mockReturnValue({
    siteConfig: { customFields: { xchangeApiUrl: 'https://api.example.com' } },
  });
});

afterEach(() => {
  vi.restoreAllMocks();
});

describe('base URL resolution', () => {
  it('passes customFields.xchangeApiUrl to createClient', async () => {
    fetchModuleList.mockResolvedValue(sampleList);

    renderHook(() => useModuleList());

    await waitFor(() => expect(createClient).toHaveBeenCalled());
    expect(createClient).toHaveBeenCalledWith('https://api.example.com');
  });

  it('falls back to http://localhost:8000 when xchangeApiUrl is absent', async () => {
    useDocusaurusContext.mockReturnValue({ siteConfig: { customFields: {} } });
    fetchModuleList.mockResolvedValue(sampleList);

    renderHook(() => useModuleList());

    await waitFor(() => expect(createClient).toHaveBeenCalled());
    expect(createClient).toHaveBeenCalledWith('http://localhost:8000');
  });

  it('falls back when customFields itself is undefined', async () => {
    useDocusaurusContext.mockReturnValue({ siteConfig: {} });
    fetchModuleList.mockResolvedValue(sampleList);

    renderHook(() => useModuleList());

    await waitFor(() => expect(createClient).toHaveBeenCalled());
    expect(createClient).toHaveBeenCalledWith('http://localhost:8000');
  });
});

describe('useModuleList', () => {
  it('transitions loading -> success', async () => {
    let resolve!: (v: ModuleListItem[]) => void;
    fetchModuleList.mockReturnValue(
      new Promise<ModuleListItem[]>((r) => {
        resolve = r;
      }),
    );

    const { result } = renderHook(() => useModuleList());

    // Initial state: loading, no data, no error.
    expect(result.current.loading).toBe(true);
    expect(result.current.data).toBeNull();
    expect(result.current.error).toBeNull();

    resolve(sampleList);

    await waitFor(() => expect(result.current.loading).toBe(false));
    expect(result.current.data).toEqual(sampleList);
    expect(result.current.error).toBeNull();
  });

  it('sets error on rejection', async () => {
    const boom = new Error('boom');
    fetchModuleList.mockRejectedValue(boom);

    const { result } = renderHook(() => useModuleList());

    await waitFor(() => expect(result.current.loading).toBe(false));
    expect(result.current.error).toBe(boom);
    expect(result.current.data).toBeNull();
  });

  it('refetch recovers after an initial failure', async () => {
    fetchModuleList.mockRejectedValueOnce(new Error('boom'));
    fetchModuleList.mockResolvedValueOnce(sampleList);

    const { result } = renderHook(() => useModuleList());

    await waitFor(() => expect(result.current.error).not.toBeNull());
    expect(result.current.data).toBeNull();

    result.current.refetch();

    await waitFor(() => expect(result.current.data).toEqual(sampleList));
    expect(result.current.error).toBeNull();
    expect(result.current.loading).toBe(false);
  });
});

describe('useModule', () => {
  it('transitions loading -> success', async () => {
    const mod = sampleModule('mod-1');
    fetchModule.mockResolvedValue(mod);

    const { result } = renderHook(() => useModule('mod-1'));

    expect(result.current.loading).toBe(true);

    await waitFor(() => expect(result.current.loading).toBe(false));
    expect(result.current.data).toEqual(mod);
    expect(result.current.error).toBeNull();
    expect(fetchModule).toHaveBeenCalledWith('mod-1');
  });

  it('sets error on rejection', async () => {
    const boom = new Error('nope');
    fetchModule.mockRejectedValue(boom);

    const { result } = renderHook(() => useModule('mod-x'));

    await waitFor(() => expect(result.current.loading).toBe(false));
    expect(result.current.error).toBe(boom);
    expect(result.current.data).toBeNull();
  });

  it('refetches when the id changes', async () => {
    fetchModule.mockImplementation((id: string) =>
      Promise.resolve(sampleModule(id)),
    );

    const { result, rerender } = renderHook(({ id }) => useModule(id), {
      initialProps: { id: 'mod-1' },
    });

    await waitFor(() => expect(result.current.data?.module.id).toBe('mod-1'));
    expect(fetchModule).toHaveBeenLastCalledWith('mod-1');

    rerender({ id: 'mod-2' });

    await waitFor(() => expect(result.current.data?.module.id).toBe('mod-2'));
    expect(fetchModule).toHaveBeenLastCalledWith('mod-2');
    expect(fetchModule).toHaveBeenCalledTimes(2);
  });

  it('refetch recovers after an initial failure', async () => {
    const mod = sampleModule('mod-1');
    fetchModule.mockRejectedValueOnce(new Error('boom'));
    fetchModule.mockResolvedValueOnce(mod);

    const { result } = renderHook(() => useModule('mod-1'));

    await waitFor(() => expect(result.current.error).not.toBeNull());

    result.current.refetch();

    await waitFor(() => expect(result.current.data).toEqual(mod));
    expect(result.current.error).toBeNull();
  });
});
