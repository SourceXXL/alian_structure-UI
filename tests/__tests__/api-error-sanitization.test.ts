const { Request, Response, Headers } = require('undici');
global.Request = Request;
global.Response = Response;
global.Headers = Headers;

const { NextRequest } = require('next/server');

jest.mock('@/lib/analytics/aggregation', () => ({
  aggregateAnalytics: jest.fn(),
}));
jest.mock('@/lib/metrics/prometheus', () => ({
  getMetricsSource: jest.fn(() => 'prometheus'),
  queryRangePanel: jest.fn(),
}));
jest.mock('@/lib/metrics/panels', () => ({
  getPanel: jest.fn(() => ({ id: 'cpu', title: 'CPU' })),
}));
jest.mock('@/lib/simulations', () => ({
  getSimulations: jest.fn(),
  runSimulation: jest.fn(),
  reloadSimulation: jest.fn(),
}));
jest.mock('@/lib/security/scanner', () => ({
  SorobanSecurityScanner: jest.fn().mockImplementation(() => ({
    analyzeContract: jest.fn().mockRejectedValue(
      new Error('RPC failure at https://internal-soroban-rpc.corp.local:8443/v1')
    ),
  })),
}));
jest.mock('@/lib/db/mock-db', () => ({
  db: {
    testCases: { findMany: jest.fn(), create: jest.fn() },
    testExecutions: { create: jest.fn(), update: jest.fn() },
  },
}));
jest.mock('@/lib/soroban/testing', () => ({
  SorobanTestingEngine: jest.fn().mockImplementation(() => ({
    simulateInvocation: jest.fn().mockRejectedValue(
      new Error('Secret RPC host https://secret-rpc.internal failed')
    ),
    calculateQualityScore: jest.fn(),
  })),
}));

const { GET: analyticsGet, clearAnalyticsCache } = require('@/app/api/analytics/route');
const { GET: metricsGet } = require('@/app/api/metrics/panel/route');
const { GET: simsGet } = require('@/app/api/simulations/route');
const { POST: simsRunPost } = require('@/app/api/simulations/run/[id]/route');
const { POST: simsReloadPost } = require('@/app/api/simulations/reload/[id]/route');
const { POST: securityPost } = require('@/app/api/security/route');
const { GET: testsGet, POST: testsPost } = require('@/app/api/tests/route');

const aggregationModule = require('@/lib/analytics/aggregation');
const prometheusModule = require('@/lib/metrics/prometheus');
const simulationsModule = require('@/lib/simulations');
const { db } = require('@/lib/db/mock-db');

describe('API route handlers sanitize internal error details (#62)', () => {
  let errorSpy: jest.SpyInstance;

  beforeEach(() => {
    jest.clearAllMocks();
    clearAnalyticsCache();
    errorSpy = jest.spyOn(console, 'error').mockImplementation(() => {});
  });

  afterEach(() => {
    errorSpy.mockRestore();
  });

  it('does not leak Horizon URL from /api/analytics', async () => {
    aggregationModule.aggregateAnalytics.mockRejectedValue(
      new Error('Failed fetching https://internal-horizon.local/accounts: 502 Bad Gateway')
    );
    const req = new NextRequest('http://localhost:3000/api/analytics');
    const res = await analyticsGet(req);
    expect(res.status).toBe(500);
    const text = JSON.stringify(await res.json());
    expect(text).not.toContain('internal-horizon.local');
    expect(errorSpy).toHaveBeenCalled();
  });

  it('does not leak Prometheus details from /api/metrics/panel', async () => {
    prometheusModule.queryRangePanel.mockRejectedValue(
      new Error('Prometheus at http://10.0.0.42:9090 returned 503')
    );
    const req = new NextRequest('http://localhost:3000/api/metrics/panel?panelId=cpu');
    const res = await metricsGet(req);
    expect(res.status).toBe(500);
    const text = JSON.stringify(await res.json());
    expect(text).not.toContain('10.0.0.42:9090');
    expect(errorSpy).toHaveBeenCalled();
  });

  it('does not leak internal errors from /api/security', async () => {
    const req = new NextRequest('http://localhost:3000/api/security', {
      method: 'POST',
      body: JSON.stringify({ action: 'scan', contractId: 'C123', network: 'testnet' }),
    });
    const res = await securityPost(req);
    expect(res.status).toBe(500);
    const text = JSON.stringify(await res.json());
    expect(text).not.toContain('internal-soroban-rpc.corp.local');
    expect(errorSpy).toHaveBeenCalled();
  });

  it('does not leak internal errors from /api/tests (GET, run, batch)', async () => {
    db.testCases.findMany.mockRejectedValue(new Error('DB socket /var/run/pg.sock refused'));
    const getRes = await testsGet(new NextRequest('http://localhost:3000/api/tests'));
    expect(getRes.status).toBe(500);
    expect(JSON.stringify(await getRes.json())).not.toContain('/var/run/pg.sock');

    db.testExecutions.create.mockResolvedValue({ id: 'exec-1' });
    db.testExecutions.update.mockResolvedValue({ id: 'exec-1', status: 'failed' });
    const runRes = await testsPost(
      new NextRequest('http://localhost:3000/api/tests', {
        method: 'POST',
        body: JSON.stringify({ action: 'run', contractId: 'C1', functionName: 'foo', args: [] }),
      })
    );
    expect(runRes.status).toBe(500);
    expect(JSON.stringify(await runRes.json())).not.toContain('secret-rpc.internal');

    const batchRes = await testsPost(
      new NextRequest('http://localhost:3000/api/tests', {
        method: 'POST',
        body: JSON.stringify({
          action: 'batch',
          tests: [{ contractId: 'C1', functionName: 'foo', args: [] }],
        }),
      })
    );
    expect(batchRes.status).toBe(200);
    expect(JSON.stringify(await batchRes.json())).not.toContain('secret-rpc.internal');
  });

  it('does not leak internal errors from /api/simulations endpoints', async () => {
    simulationsModule.getSimulations.mockRejectedValue(new Error('ENOENT /etc/secret-sim.json'));
    const listRes = await simsGet();
    expect(listRes.status).toBe(500);
    expect(JSON.stringify(await listRes.json())).not.toContain('/etc/secret-sim.json');

    simulationsModule.runSimulation.mockRejectedValue(new Error('stack trace /srv/app/sim.ts'));
    const runRes = await simsRunPost(new Request('http://localhost:3000'), { params: { id: '1' } });
    expect(runRes.status).toBe(500);
    expect(JSON.stringify(await runRes.json())).not.toContain('/srv/app/sim.ts');

    simulationsModule.reloadSimulation.mockRejectedValue(new Error('internal reload secret'));
    const reloadRes = await simsReloadPost(new Request('http://localhost:3000'), {
      params: { id: '1' },
    });
    expect(reloadRes.status).toBe(500);
    expect(JSON.stringify(await reloadRes.json())).not.toContain('internal reload secret');
  });
});
