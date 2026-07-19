import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { createClient } from './client';
import { XchangeApiError } from './types';

// Sample snake_case payloads mirroring the FastAPI responses.
const moduleListPayload = [
  {
    id: 'mod-1',
    name: 'Acme Yard',
    short_name: 'ACME',
    owner: 'Jane Doe',
    city: 'Springfield',
    state: 'IL',
    region: 'americas/north-america/united-states',
    file_path: 'americas/north-america/united-states/acme.json',
    consignee_count: 3,
    spot_count: 7,
    workorder_count: 12,
    cartype_count: 4,
  },
  {
    id: 'mod-2',
    name: 'Beta Junction',
    short_name: null,
    owner: 'John Smith',
    city: null,
    state: null,
    region: 'americas',
    file_path: 'americas/beta.json',
    consignee_count: 0,
    spot_count: 0,
    workorder_count: 0,
    cartype_count: 0,
  },
];

const moduleFilePayload = {
  module: {
    id: 'mod-1',
    name: 'Acme Yard',
    short_name: 'ACME',
    owner: 'Jane Doe',
    city: 'Springfield',
    state: 'IL',
    size: 'L',
    description: 'A yard',
    remarks: null,
    isYard: true,
  },
  workorder: [
    {
      id: 'wo-1',
      moduleId: 'mod-1',
      spotId: 'spot-1',
      consigneeId: 'con-1',
      carId: 'car-1',
      direction: 'in',
      spot: 'A',
      track: 1,
      cpw: 2,
      active: true,
    },
  ],
  carType: [
    {
      id: 'ct-1',
      code: 'XM',
      short: 'Box',
      description: 'Boxcar',
      class: 'freight',
      era: 'modern',
      length: 50,
    },
  ],
  consignee: [{ id: 'con-1', moduleId: 'mod-1', name: 'Widgets Inc', remarks: null }],
  spot: [
    {
      id: 'spot-1',
      moduleId: 'mod-1',
      track: 1,
      spot: 'A',
      length: 50,
      direction: 'north',
      isYard: null,
      active: true,
    },
  ],
  file_path: 'americas/north-america/united-states/acme.json',
  region: 'americas/north-america/united-states',
};

function jsonResponse(body: unknown, status = 200): Response {
  return {
    ok: status >= 200 && status < 300,
    status,
    json: () => Promise.resolve(body),
  } as unknown as Response;
}

describe('createClient', () => {
  let fetchMock: ReturnType<typeof vi.fn>;

  beforeEach(() => {
    fetchMock = vi.fn();
    vi.stubGlobal('fetch', fetchMock);
  });

  afterEach(() => {
    vi.unstubAllGlobals();
    vi.restoreAllMocks();
  });

  describe('fetchModuleList', () => {
    it('builds the correct URL from the base', async () => {
      fetchMock.mockResolvedValue(jsonResponse(moduleListPayload));
      const client = createClient('https://api.example.com');

      await client.fetchModuleList();

      expect(fetchMock).toHaveBeenCalledTimes(1);
      expect(fetchMock.mock.calls[0][0]).toBe('https://api.example.com/modules');
    });

    it('strips a trailing slash from the base URL', async () => {
      fetchMock.mockResolvedValue(jsonResponse(moduleListPayload));
      const client = createClient('https://api.example.com/');

      await client.fetchModuleList();

      expect(fetchMock.mock.calls[0][0]).toBe('https://api.example.com/modules');
    });

    it('normalizes snake_case keys to camelCase', async () => {
      fetchMock.mockResolvedValue(jsonResponse(moduleListPayload));
      const client = createClient('https://api.example.com');

      const list = await client.fetchModuleList();

      expect(list).toHaveLength(2);
      expect(list[0]).toMatchObject({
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
      });
      // Original snake_case keys must be gone.
      expect(list[0]).not.toHaveProperty('short_name');
      expect(list[0]).not.toHaveProperty('file_path');
      expect(list[0]).not.toHaveProperty('consignee_count');
      // null values are preserved.
      expect(list[1].shortName).toBeNull();
    });

    it('throws XchangeApiError with the status on a non-2xx response', async () => {
      fetchMock.mockResolvedValue(jsonResponse({ detail: 'boom' }, 500));
      const client = createClient('https://api.example.com');

      await expect(client.fetchModuleList()).rejects.toThrowError(XchangeApiError);
      await expect(client.fetchModuleList()).rejects.toMatchObject({ status: 500 });
    });
  });

  describe('fetchModule', () => {
    it('builds the correct URL with the module id', async () => {
      fetchMock.mockResolvedValue(jsonResponse(moduleFilePayload));
      const client = createClient('https://api.example.com');

      await client.fetchModule('mod-1');

      expect(fetchMock.mock.calls[0][0]).toBe('https://api.example.com/modules/mod-1');
    });

    it('encodes the module id in the URL', async () => {
      fetchMock.mockResolvedValue(jsonResponse(moduleFilePayload));
      const client = createClient('https://api.example.com');

      await client.fetchModule('a/b c');

      expect(fetchMock.mock.calls[0][0]).toBe('https://api.example.com/modules/a%2Fb%20c');
    });

    it('normalizes top-level snake_case keys and preserves nested arrays', async () => {
      fetchMock.mockResolvedValue(jsonResponse(moduleFilePayload));
      const client = createClient('https://api.example.com');

      const mod = await client.fetchModule('mod-1');

      expect(mod.filePath).toBe('americas/north-america/united-states/acme.json');
      expect(mod).not.toHaveProperty('file_path');
      expect(mod.region).toBe('americas/north-america/united-states');
      expect(mod.module.shortName).toBe('ACME');
      expect(mod.module).not.toHaveProperty('short_name');
      expect(mod.module.isYard).toBe(true);
      expect(mod.consignee).toHaveLength(1);
      expect(mod.consignee[0].moduleId).toBe('mod-1');
      expect(mod.workorder[0].carId).toBe('car-1');
      expect(mod.carType[0].description).toBe('Boxcar');
      expect(mod.spot[0].isYard).toBeNull();
    });

    it('throws XchangeApiError with status 404 when the module is missing', async () => {
      fetchMock.mockResolvedValue(jsonResponse({ detail: 'Module not found: x' }, 404));
      const client = createClient('https://api.example.com');

      await expect(client.fetchModule('x')).rejects.toMatchObject({
        status: 404,
      });
    });
  });

  describe('malformed JSON', () => {
    it('wraps a JSON parse failure in an XchangeApiError', async () => {
      const bad = {
        ok: true,
        status: 200,
        json: () => Promise.reject(new SyntaxError('Unexpected token')),
      } as unknown as Response;
      fetchMock.mockResolvedValue(bad);
      const client = createClient('https://api.example.com');

      await expect(client.fetchModuleList()).rejects.toThrowError(XchangeApiError);
    });
  });
});
