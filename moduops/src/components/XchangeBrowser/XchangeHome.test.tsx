import React from 'react';
import { render, screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import type { ModuleListItem } from './api/types';
import type { UseAsyncResult } from './api/useModuleList';

// --- Mock the data hook -----------------------------------------------------
// The task requires XchangeHome to source its data from useModuleList() rather
// than the build-time JSON import. We control the hook's return per-test.
const useModuleList = vi.fn<() => UseAsyncResult<ModuleListItem[]>>();

vi.mock('./api/useModuleList', () => ({
  useModuleList: () => useModuleList(),
}));

// --- Stub Docusaurus/theme aliases ------------------------------------------
// The Vitest config aliases every `@docusaurus/*`, `@theme/*`, and `@site/*`
// import to a single shared stub file (src/test/stubs/empty.ts). Because they
// collapse to one module, we mock that shared stub once with a superset of the
// exports XchangeHome needs: a pass-through default component (used as both
// @theme/Layout and @docusaurus/Link) plus useLocation/useHistory.
const replace = vi.fn();

vi.mock('../../test/stubs/empty', () => {
  const PassThrough = ({ children, ...props }: { children?: React.ReactNode }) => (
    <>{children}</>
  );
  return {
    __esModule: true,
    default: PassThrough,
    useLocation: () => ({ search: '' }),
    useHistory: () => ({ replace }),
  };
});

// Import AFTER mocks are registered.
import XchangeHome from './XchangeHome';

const sampleModules: ModuleListItem[] = [
  {
    id: 'mod-1',
    name: 'Acme Yard',
    shortName: 'ACME',
    owner: 'Jane Doe',
    city: 'Springfield',
    state: 'IL',
    region: 'americas/north-america/united-states',
    filePath: 'americas/north-america/united-states/acme.json',
    consigneeCount: 3,
    spotCount: 7,
    workorderCount: 12,
    cartypeCount: 4,
  },
  {
    id: 'mod-2',
    name: 'Beta Junction',
    shortName: null,
    owner: 'John Smith',
    city: 'Portland',
    state: 'OR',
    region: 'americas/north-america/united-states',
    filePath: 'americas/north-america/united-states/beta.json',
    consigneeCount: 0,
    spotCount: 0,
    workorderCount: 0,
    cartypeCount: 0,
  },
];

function success(data: ModuleListItem[]): UseAsyncResult<ModuleListItem[]> {
  return { data, loading: false, error: null, refetch: vi.fn() };
}

beforeEach(() => {
  vi.clearAllMocks();
});

afterEach(() => {
  vi.restoreAllMocks();
});

describe('XchangeHome', () => {
  it('renders the module list on success', () => {
    useModuleList.mockReturnValue(success(sampleModules));

    render(<XchangeHome />);

    expect(screen.getByText('Acme Yard')).toBeInTheDocument();
    expect(screen.getByText('Beta Junction')).toBeInTheDocument();
  });

  it('filters the list client-side from the search box', async () => {
    const user = userEvent.setup();
    useModuleList.mockReturnValue(success(sampleModules));

    render(<XchangeHome />);
    expect(screen.getByText('Beta Junction')).toBeInTheDocument();

    await user.type(
      screen.getByPlaceholderText(/search by module name/i),
      'Acme',
    );

    expect(screen.getByText('Acme Yard')).toBeInTheDocument();
    expect(screen.queryByText('Beta Junction')).not.toBeInTheDocument();
  });

  it('shows the loading state while fetching', () => {
    useModuleList.mockReturnValue({
      data: null,
      loading: true,
      error: null,
      refetch: vi.fn(),
    });

    render(<XchangeHome />);

    // XchangeLoading renders an MUI CircularProgress (role="progressbar").
    expect(screen.getByRole('progressbar')).toBeInTheDocument();
    expect(screen.queryByText('Acme Yard')).not.toBeInTheDocument();
  });

  it('shows the error state with a working retry', async () => {
    const user = userEvent.setup();
    const refetch = vi.fn();
    useModuleList.mockReturnValue({
      data: null,
      loading: false,
      error: new Error('boom'),
      refetch,
    });

    render(<XchangeHome />);

    expect(screen.getByRole('alert')).toBeInTheDocument();
    await user.click(screen.getByRole('button', { name: /retry/i }));
    expect(refetch).toHaveBeenCalledTimes(1);
  });

  it('shows an empty state when the list is empty', () => {
    useModuleList.mockReturnValue(success([]));

    render(<XchangeHome />);

    expect(screen.getByText(/no modules/i)).toBeInTheDocument();
    expect(screen.queryByText('Acme Yard')).not.toBeInTheDocument();
  });
});
