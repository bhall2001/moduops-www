import React from 'react';
import { render, screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import type { ModuleFile } from './api/types';
import { XchangeApiError } from './api/types';

// --- Mock the API data hook -------------------------------------------------
const useModule = vi.fn();
vi.mock('./api', () => ({
  useModule: (id: string) => useModule(id),
  XchangeApiError,
}));

// --- Stub Docusaurus router / Link / Layout ---------------------------------
// The Vitest config aliases @docusaurus/* and @theme/* to a single shared stub
// module, so all three specifiers resolve to the same file. They must therefore
// be mocked together in one factory that exposes every export the component
// pulls in: useLocation (from @docusaurus/router), Link and Layout (default).
// `vi.mock` factories are hoisted above module-level consts, so shared state
// used inside them must be created with `vi.hoisted`.
const { useLocation, docusaurusStub } = vi.hoisted(() => {
  const useLocationFn = vi.fn();
  // Serves as both Link (@docusaurus/Link default) and Layout (@theme/Layout
  // default): renders an anchor when given `to`, otherwise a plain wrapper.
  const DefaultStub = ({
    children,
    to,
    ...rest
  }: {
    children: React.ReactNode;
    to?: string;
  }) =>
    to !== undefined ? (
      <a href={to} {...rest}>
        {children}
      </a>
    ) : (
      <div>{children}</div>
    );

  return {
    useLocation: useLocationFn,
    // All three specifiers resolve to the same aliased stub, and Vitest keys
    // mocks by resolved module path — so one factory supplies the union of
    // every export (default doubles as Link and Layout).
    docusaurusStub: () => ({
      __esModule: true,
      default: DefaultStub,
      useLocation: () => useLocationFn(),
    }),
  };
});

vi.mock('@docusaurus/router', docusaurusStub);
vi.mock('@docusaurus/Link', docusaurusStub);
vi.mock('@theme/Layout', docusaurusStub);

// Import AFTER mocks are registered.
import ModulePage from './ModulePage';

const sampleModule = (id: string): ModuleFile => ({
  module: {
    id,
    name: 'Acme Yard',
    shortName: 'ACME',
    owner: 'Jane Doe',
    city: 'Springfield',
    state: 'IL',
    size: 'L',
    description: 'A busy interchange yard.',
    remarks: null,
    isYard: true,
  },
  workorder: [
    {
      id: 'wo-1',
      moduleId: id,
      spotId: 'spot-1',
      consigneeId: 'con-1',
      carId: 'car-1',
      direction: 'N',
      spot: 'Dock 1',
      track: 1,
      cpw: 2,
      active: true,
    },
  ],
  carType: [
    {
      id: 'car-1',
      code: 'XM',
      short: 'XM',
      description: 'Boxcar',
      class: 'freight',
      era: null,
      length: 50,
    },
  ],
  consignee: [{ id: 'con-1', moduleId: id, name: 'Acme Co', remarks: null }],
  spot: [
    {
      id: 'spot-1',
      moduleId: id,
      track: 1,
      spot: 'Dock 1',
      length: 60,
      direction: 'N',
      isYard: null,
      active: true,
      used: 0,
    },
  ],
  filePath: `americas/${id}.json`,
  region: 'americas/us',
});

beforeEach(() => {
  vi.clearAllMocks();
  useLocation.mockReturnValue({ pathname: '/xchange/module/mod-1' });
});

afterEach(() => {
  vi.restoreAllMocks();
});

describe('ModulePage', () => {
  it('passes the id from the URL to useModule', () => {
    useModule.mockReturnValue({
      data: sampleModule('mod-1'),
      loading: false,
      error: null,
      refetch: vi.fn(),
    });

    render(<ModulePage />);

    expect(useModule).toHaveBeenCalledWith('mod-1');
  });

  it('renders module detail on success', () => {
    useModule.mockReturnValue({
      data: sampleModule('mod-1'),
      loading: false,
      error: null,
      refetch: vi.fn(),
    });

    render(<ModulePage />);

    // Header name (appears in heading + breadcrumb) and owner.
    expect(
      screen.getByRole('heading', { name: 'Acme Yard' }),
    ).toBeInTheDocument();
    expect(screen.getByText('Jane Doe')).toBeInTheDocument();
    // Nested detail data renders (consignee name in default tab).
    expect(screen.getByText('Acme Co')).toBeInTheDocument();
    // Download link uses the camelCase filePath from the API.
    const download = screen.getByRole('link', { name: /download module/i });
    expect(download).toHaveAttribute(
      'href',
      expect.stringContaining('americas/mod-1.json'),
    );
  });

  it('renders the loading state while fetching', () => {
    useModule.mockReturnValue({
      data: null,
      loading: true,
      error: null,
      refetch: vi.fn(),
    });

    render(<ModulePage />);

    expect(screen.getByRole('progressbar')).toBeInTheDocument();
  });

  it('renders the error state with a working retry on non-404 errors', async () => {
    const refetch = vi.fn();
    useModule.mockReturnValue({
      data: null,
      loading: false,
      error: new XchangeApiError('boom', 500),
      refetch,
    });

    render(<ModulePage />);

    expect(screen.getByRole('alert')).toBeInTheDocument();

    const user = userEvent.setup();
    await user.click(screen.getByRole('button', { name: /retry/i }));
    expect(refetch).toHaveBeenCalledTimes(1);
  });

  it('renders the Module Not Found UI on a 404 error', () => {
    useModule.mockReturnValue({
      data: null,
      loading: false,
      error: new XchangeApiError('not found', 404),
      refetch: vi.fn(),
    });

    render(<ModulePage />);

    expect(
      screen.getByRole('heading', { name: /module not found/i }),
    ).toBeInTheDocument();
    expect(screen.queryByRole('alert')).not.toBeInTheDocument();
    expect(
      screen.getByRole('link', { name: /back to xchange/i }),
    ).toBeInTheDocument();
  });

  it('renders the Module Not Found UI when the fetch resolves with no data', () => {
    useModule.mockReturnValue({
      data: null,
      loading: false,
      error: null,
      refetch: vi.fn(),
    });

    render(<ModulePage />);

    expect(
      screen.getByRole('heading', { name: /module not found/i }),
    ).toBeInTheDocument();
  });
});
