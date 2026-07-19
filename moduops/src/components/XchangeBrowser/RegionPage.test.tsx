import React from 'react';
import { render, screen } from '@testing-library/react';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import type { ModuleListItem } from './api/types';
import type { UseAsyncResult } from './api/useModuleList';

// Hoisted mock functions (usable inside the hoisted vi.mock factories below).
const { useModuleList, useLocation } = vi.hoisted(() => ({
  useModuleList: vi.fn(),
  useLocation: vi.fn(),
}));

// --- Mock the data hook -----------------------------------------------------
// RegionPage should source its data from useModuleList(), not a JSON import.
vi.mock('./api', () => ({
  useModuleList: () => useModuleList(),
}));

// --- Mock Docusaurus / theme modules ----------------------------------------
// NOTE: vitest.config aliases every `@docusaurus/*`, `@theme/*`, and `@site/*`
// specifier to the SAME stub module, so `vi.mock` calls against them all resolve
// to one module id (last-wins). We therefore give each the same factory that
// satisfies Layout, Link, and useLocation together. The default export renders
// its children so both `<Layout>` and `<Link>` are passthroughs.
vi.mock('@theme/Layout', () => ({
  __esModule: true,
  default: ({ children, to }: { children: React.ReactNode; to?: string }) => (
    <span data-to={to}>{children}</span>
  ),
  useLocation: () => useLocation(),
}));
vi.mock('@docusaurus/Link', () => ({
  __esModule: true,
  default: ({ children, to }: { children: React.ReactNode; to?: string }) => (
    <span data-to={to}>{children}</span>
  ),
  useLocation: () => useLocation(),
}));
vi.mock('@docusaurus/router', () => ({
  __esModule: true,
  default: ({ children, to }: { children: React.ReactNode; to?: string }) => (
    <span data-to={to}>{children}</span>
  ),
  useLocation: () => useLocation(),
}));

// Import AFTER mocks are registered.
import RegionPage from './RegionPage';

function makeModule(over: Partial<ModuleListItem>): ModuleListItem {
  return {
    id: 'id',
    name: 'Name',
    shortName: null,
    owner: 'Owner',
    city: null,
    state: null,
    region: 'americas',
    filePath: 'americas/id.json',
    consigneeCount: 0,
    spotCount: 0,
    workorderCount: 0,
    cartypeCount: 0,
    ...over,
  };
}

const modules: ModuleListItem[] = [
  makeModule({ id: 'm-usa', name: 'USA Direct', region: 'americas/usa' }),
  makeModule({ id: 'm-il', name: 'Illinois Depot', region: 'americas/usa/illinois' }),
  makeModule({ id: 'm-eu', name: 'Euro Yard', region: 'europe' }),
];

function result(over: Partial<UseAsyncResult<ModuleListItem[]>>): UseAsyncResult<ModuleListItem[]> {
  return {
    data: null,
    loading: false,
    error: null,
    refetch: vi.fn(),
    ...over,
  };
}

beforeEach(() => {
  vi.clearAllMocks();
  useLocation.mockReturnValue({ pathname: '/xchange/region/americas/usa' });
});

afterEach(() => {
  vi.restoreAllMocks();
});

describe('RegionPage', () => {
  it('renders a loading indicator while data is loading', () => {
    useModuleList.mockReturnValue(result({ loading: true }));

    render(<RegionPage />);

    expect(screen.getByRole('progressbar')).toBeInTheDocument();
  });

  it('renders an error state with a retry control on failure', () => {
    const refetch = vi.fn();
    useModuleList.mockReturnValue(
      result({ error: new Error('boom'), refetch }),
    );

    render(<RegionPage />);

    expect(screen.getByRole('alert')).toBeInTheDocument();
    expect(
      screen.getByRole('button', { name: /retry/i }),
    ).toBeInTheDocument();
  });

  it('filters modules to the region derived from the URL path', () => {
    useModuleList.mockReturnValue(result({ data: modules }));

    render(<RegionPage />);

    // Direct module in americas/usa is shown.
    expect(screen.getByText('USA Direct')).toBeInTheDocument();
    // Module from a different region tree is not shown.
    expect(screen.queryByText('Euro Yard')).not.toBeInTheDocument();
  });

  it('renders breadcrumbs reflecting the region path segments', () => {
    useModuleList.mockReturnValue(result({ data: modules }));

    render(<RegionPage />);

    // Root Xchange crumb plus a segment for the current region.
    expect(screen.getByText('Xchange')).toBeInTheDocument();
    expect(screen.getAllByText('Usa').length).toBeGreaterThan(0);
  });

  it('renders a sub-region tree entry for child regions', () => {
    useModuleList.mockReturnValue(result({ data: modules }));

    render(<RegionPage />);

    // americas/usa/illinois is a child of the current region.
    expect(screen.getByText('Illinois')).toBeInTheDocument();
  });

  it('renders an empty state when no modules match the region', () => {
    useLocation.mockReturnValue({ pathname: '/xchange/region/antarctica' });
    useModuleList.mockReturnValue(result({ data: modules }));

    render(<RegionPage />);

    expect(screen.getByText(/no modules in this region/i)).toBeInTheDocument();
  });

  it('treats null data as empty rather than crashing', () => {
    useModuleList.mockReturnValue(result({ data: null }));

    render(<RegionPage />);

    expect(screen.getByText(/no modules in this region/i)).toBeInTheDocument();
  });
});
