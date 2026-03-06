// Tests for input validation and config helpers
// These run without any API keys or network access.

// Pull the private helpers out by re-importing and extracting via module internals.
// Since they're not exported, we test them indirectly via the HTTP layer.

const request = require('supertest');

// Mock node-fetch so no real HTTP calls are made
jest.mock('node-fetch', () => jest.fn());

// Mock statusStore so no file I/O happens
jest.mock('../statusStore', () => ({
  setStatus: jest.fn().mockResolvedValue(undefined),
  getStatus: jest.fn().mockResolvedValue(null),
}));

const app = require('../index');

describe('POST /api/stk-push – input validation', () => {
  const validBody = { phone: '+255712345678', amount: 100, ref: 'SAVINGS01', providerId: 'mpesa_tz' };

  test('rejects missing phone', async () => {
    const res = await request(app).post('/api/stk-push').send({ ...validBody, phone: undefined });
    expect(res.status).toBe(400);
    expect(res.body.details).toEqual(expect.arrayContaining([expect.stringMatching(/phone/)]));
  });

  test('rejects invalid phone format', async () => {
    const res = await request(app).post('/api/stk-push').send({ ...validBody, phone: 'abc' });
    expect(res.status).toBe(400);
    expect(res.body.details).toEqual(expect.arrayContaining([expect.stringMatching(/phone/)]));
  });

  test('rejects zero amount', async () => {
    const res = await request(app).post('/api/stk-push').send({ ...validBody, amount: 0 });
    expect(res.status).toBe(400);
    expect(res.body.details).toEqual(expect.arrayContaining([expect.stringMatching(/amount/)]));
  });

  test('rejects negative amount', async () => {
    const res = await request(app).post('/api/stk-push').send({ ...validBody, amount: -50 });
    expect(res.status).toBe(400);
    expect(res.body.details).toEqual(expect.arrayContaining([expect.stringMatching(/amount/)]));
  });

  test('rejects non-numeric amount', async () => {
    const res = await request(app).post('/api/stk-push').send({ ...validBody, amount: 'much' });
    expect(res.status).toBe(400);
    expect(res.body.details).toEqual(expect.arrayContaining([expect.stringMatching(/amount/)]));
  });

  test('rejects missing ref', async () => {
    const res = await request(app).post('/api/stk-push').send({ ...validBody, ref: '' });
    expect(res.status).toBe(400);
    expect(res.body.details).toEqual(expect.arrayContaining([expect.stringMatching(/ref/)]));
  });

  test('rejects ref longer than 12 chars', async () => {
    const res = await request(app).post('/api/stk-push').send({ ...validBody, ref: 'ABCDEFGHIJKLM' });
    expect(res.status).toBe(400);
    expect(res.body.details).toEqual(expect.arrayContaining([expect.stringMatching(/ref/)]));
  });

  test('rejects missing providerId', async () => {
    const res = await request(app).post('/api/stk-push').send({ ...validBody, providerId: undefined });
    expect(res.status).toBe(400);
    expect(res.body.details).toEqual(expect.arrayContaining([expect.stringMatching(/providerId/)]));
  });

  test('rejects unknown providerId', async () => {
    const res = await request(app).post('/api/stk-push').send({ ...validBody, providerId: 'mpesa_xx' });
    expect(res.status).toBe(400);
    expect(res.body.error).toMatch(/Unknown providerId/);
  });

  test('returns multiple validation errors at once', async () => {
    const res = await request(app)
      .post('/api/stk-push')
      .send({ phone: 'bad', amount: -1, ref: '', providerId: 'mpesa_tz' });
    expect(res.status).toBe(400);
    expect(res.body.details.length).toBeGreaterThanOrEqual(3);
  });
});

describe('POST /api/status – validation', () => {
  test('rejects missing checkoutRequestId', async () => {
    const res = await request(app).post('/api/status').send({});
    expect(res.status).toBe(400);
    expect(res.body.error).toMatch(/checkoutRequestId/);
  });

  test('rejects empty string checkoutRequestId', async () => {
    const res = await request(app).post('/api/status').send({ checkoutRequestId: '   ' });
    expect(res.status).toBe(400);
    expect(res.body.error).toMatch(/checkoutRequestId/);
  });

  test('returns pending when not found', async () => {
    const res = await request(app).post('/api/status').send({ checkoutRequestId: 'abc123' });
    expect(res.status).toBe(404);
    expect(res.body.status).toBe('pending');
  });
});

describe('POST /api/callback', () => {
  const { setStatus } = require('../statusStore');

  beforeEach(() => setStatus.mockClear());

  test('handles Safaricom-style callback (success)', async () => {
    const res = await request(app).post('/api/callback').send({
      Body: { stkCallback: { CheckoutRequestID: 'ws_CO_123', ResultCode: 0 } },
    });
    expect(res.status).toBe(200);
    expect(setStatus).toHaveBeenCalledWith('ws_CO_123', 'success', expect.any(Object));
  });

  test('handles Safaricom-style callback (failed)', async () => {
    const res = await request(app).post('/api/callback').send({
      Body: { stkCallback: { CheckoutRequestID: 'ws_CO_456', ResultCode: 1032 } },
    });
    expect(res.status).toBe(200);
    expect(setStatus).toHaveBeenCalledWith('ws_CO_456', 'failed', expect.any(Object));
  });

  test('handles Vodacom-style callback', async () => {
    const res = await request(app).post('/api/callback').send({
      CheckoutRequestID: 'tz_CO_789',
      ResultCode: 0,
    });
    expect(res.status).toBe(200);
    expect(setStatus).toHaveBeenCalledWith('tz_CO_789', 'success', expect.any(Object));
  });

  test('does not call setStatus when CheckoutRequestID is absent', async () => {
    const res = await request(app).post('/api/callback').send({ someOtherField: true });
    expect(res.status).toBe(200);
    expect(setStatus).not.toHaveBeenCalled();
  });
});

describe('GET /health', () => {
  test('returns ok', async () => {
    const res = await request(app).get('/health');
    expect(res.status).toBe(200);
    expect(res.body.status).toBe('ok');
  });
});
