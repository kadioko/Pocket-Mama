require('dotenv').config();
const express = require('express');
const bodyParser = require('body-parser');
const fetch = require('node-fetch');
const cors = require('cors');
const rateLimit = require('express-rate-limit');
const { setStatus, getStatus } = require('./statusStore');

const app = express();

// ── Middleware ────────────────────────────────────────────────────────────────
app.use(cors());
app.use(bodyParser.json());

// Attach a correlation ID to every request for tracing
app.use((req, _res, next) => {
  req.id = `${Date.now()}-${Math.random().toString(36).slice(2, 8)}`;
  next();
});

// ── Structured logger ─────────────────────────────────────────────────────────
const log = {
  info: (reqId, msg, data = {}) =>
    console.log(JSON.stringify({ level: 'info', reqId, msg, ...data, ts: new Date().toISOString() })),
  warn: (reqId, msg, data = {}) =>
    console.warn(JSON.stringify({ level: 'warn', reqId, msg, ...data, ts: new Date().toISOString() })),
  error: (reqId, msg, data = {}) =>
    console.error(JSON.stringify({ level: 'error', reqId, msg, ...data, ts: new Date().toISOString() })),
};

// ── Rate limiting ─────────────────────────────────────────────────────────────
const stkLimiter = rateLimit({
  windowMs: 60 * 1000,
  max: 10,
  message: { error: 'Too many payment requests, please try again later.' },
  standardHeaders: true,
  legacyHeaders: false,
});

// ── M-Pesa provider configs ───────────────────────────────────────────────────
const configs = {
  mpesa_tz: {
    consumerKey: process.env.MPESA_TZ_CONSUMER_KEY,
    consumerSecret: process.env.MPESA_TZ_CONSUMER_SECRET,
    shortcode: process.env.MPESA_TZ_SHORTCODE,
    passkey: process.env.MPESA_TZ_PASSKEY,
    baseUrl: process.env.MPESA_TZ_BASE_URL,
    callbackUrl: process.env.MPESA_TZ_CALLBACK_URL,
  },
  mpesa_ke: {
    consumerKey: process.env.MPESA_KE_CONSUMER_KEY,
    consumerSecret: process.env.MPESA_KE_CONSUMER_SECRET,
    shortcode: process.env.MPESA_KE_SHORTCODE,
    passkey: process.env.MPESA_KE_PASSKEY,
    baseUrl: process.env.MPESA_KE_BASE_URL,
    callbackUrl: process.env.MPESA_KE_CALLBACK_URL,
  },
};

function getMpesaConfig(providerId) {
  const cfg = configs[providerId];
  if (!cfg) throw new Error(`Unknown providerId: "${providerId}". Valid options: ${Object.keys(configs).join(', ')}`);
  return cfg;
}

// ── OAuth token cache ─────────────────────────────────────────────────────────
const tokenCache = {};
const TOKEN_TTL_MS = 55 * 60 * 1000; // 55 min (M-Pesa tokens expire in 60 min)

async function getToken(cfg, reqId) {
  const cacheKey = cfg.consumerKey;
  const cached = tokenCache[cacheKey];
  if (cached && Date.now() < cached.expiresAt) {
    log.info(reqId, 'Using cached OAuth token');
    return cached.token;
  }

  const url = `${cfg.baseUrl}/oauth/v1/generate?grant_type=client_credentials`;
  const res = await fetch(url, {
    headers: {
      Authorization: 'Basic ' + Buffer.from(`${cfg.consumerKey}:${cfg.consumerSecret}`).toString('base64'),
    },
    signal: AbortSignal.timeout(10_000),
  });

  if (!res.ok) {
    const text = await res.text().catch(() => '');
    throw new Error(`Failed to get OAuth token: ${res.status} ${text}`);
  }

  let data;
  try {
    data = await res.json();
  } catch {
    throw new Error('Failed to parse OAuth token response as JSON');
  }

  if (!data.access_token) throw new Error('OAuth response missing access_token');

  tokenCache[cacheKey] = { token: data.access_token, expiresAt: Date.now() + TOKEN_TTL_MS };
  log.info(reqId, 'Fetched new OAuth token');
  return data.access_token;
}

// ── STK Push helper ───────────────────────────────────────────────────────────
async function sendStkPush(cfg, token, phone, amount, ref, reqId) {
  const timestamp = new Date().toISOString().replace(/[-T:Z.]/g, '').slice(0, 14);
  const password = Buffer.from(`${cfg.shortcode}${cfg.passkey}${timestamp}`).toString('base64');
  const body = {
    BusinessShortCode: cfg.shortcode,
    Password: password,
    Timestamp: timestamp,
    TransactionType: 'CustomerPayBillOnline',
    Amount: amount,
    PartyA: phone,
    PartyB: cfg.shortcode,
    PhoneNumber: phone,
    CallBackURL: cfg.callbackUrl,
    AccountReference: ref,
    TransactionDesc: ref,
  };

  const url = `${cfg.baseUrl}/mpesa/stkpush/v1/processrequest`;
  const res = await fetch(url, {
    method: 'POST',
    headers: { Authorization: `Bearer ${token}`, 'Content-Type': 'application/json' },
    body: JSON.stringify(body),
    signal: AbortSignal.timeout(15_000),
  });

  let data;
  try {
    data = await res.json();
  } catch {
    throw new Error(`STK Push response not JSON (status ${res.status})`);
  }

  if (!res.ok) throw new Error(data.errorMessage || `STK Push failed with status ${res.status}`);

  log.info(reqId, 'STK Push sent', { CheckoutRequestID: data.CheckoutRequestID });
  return data;
}

// ── Input validation ──────────────────────────────────────────────────────────
const PHONE_RE = /^\+?[1-9]\d{8,14}$/;

function validateStkPushBody({ phone, amount, ref, providerId }) {
  const errors = [];
  if (!phone || !PHONE_RE.test(phone)) errors.push('phone must be a valid international number (e.g. +255712345678)');
  if (amount == null || isNaN(Number(amount)) || Number(amount) <= 0) errors.push('amount must be a positive number');
  if (!ref || typeof ref !== 'string' || ref.trim().length === 0) errors.push('ref is required');
  if (ref && ref.length > 12) errors.push('ref must be 12 characters or fewer');
  if (!providerId) errors.push('providerId is required (mpesa_tz or mpesa_ke)');
  return errors;
}

// ── Routes ────────────────────────────────────────────────────────────────────
app.post('/api/stk-push', stkLimiter, async (req, res) => {
  const { phone, amount, ref, providerId } = req.body;
  const reqId = req.id;

  const errors = validateStkPushBody({ phone, amount, ref, providerId });
  if (errors.length) {
    log.warn(reqId, 'Validation failed', { errors });
    return res.status(400).json({ error: 'Validation failed', details: errors });
  }

  let cfg;
  try {
    cfg = getMpesaConfig(providerId);
  } catch (e) {
    log.warn(reqId, e.message);
    return res.status(400).json({ error: e.message });
  }

  try {
    const token = await getToken(cfg, reqId);
    const result = await sendStkPush(cfg, token, phone, Number(amount), ref.trim(), reqId);

    // Normalise CheckoutRequestID across providers
    const checkoutRequestId =
      result.CheckoutRequestID ||
      result.checkoutRequestId ||
      result.output_TransactionID ||
      null;

    res.json({ ...result, checkoutRequestId });
  } catch (e) {
    log.error(reqId, 'STK Push error', { message: e.message });
    res.status(500).json({ error: e.message || 'Proxy error' });
  }
});

app.post('/api/callback', (req, res) => {
  const body = req.body;
  const reqId = req.id;
  let checkoutRequestId = '';
  let status = 'unknown';

  if (body?.Body?.stkCallback) {
    // Safaricom style
    checkoutRequestId = body.Body.stkCallback.CheckoutRequestID || '';
    status = body.Body.stkCallback.ResultCode === 0 ? 'success' : 'failed';
  } else if (body?.CheckoutRequestID) {
    // Vodacom / custom style
    checkoutRequestId = body.CheckoutRequestID;
    status = body.ResultCode === 0 ? 'success' : 'failed';
  }

  if (checkoutRequestId) {
    setStatus(checkoutRequestId, status, body)
      .then(() => log.info(reqId, 'Callback saved', { checkoutRequestId, status }))
      .catch((err) => log.error(reqId, 'Failed to save callback status', { error: err.message }));
  } else {
    log.warn(reqId, 'Callback missing CheckoutRequestID');
  }

  res.sendStatus(200);
});

app.post('/api/status', async (req, res) => {
  const { checkoutRequestId } = req.body;
  const reqId = req.id;

  if (!checkoutRequestId || typeof checkoutRequestId !== 'string' || checkoutRequestId.trim().length === 0) {
    return res.status(400).json({ error: 'checkoutRequestId is required and must be a non-empty string' });
  }

  try {
    const status = await getStatus(checkoutRequestId.trim());
    if (!status) return res.status(404).json({ status: 'pending' });
    res.json(status);
  } catch (e) {
    log.error(reqId, 'Status lookup error', { error: e.message });
    res.status(500).json({ error: 'Failed to retrieve status' });
  }
});

// ── Health check ──────────────────────────────────────────────────────────────
app.get('/health', (_req, res) => res.json({ status: 'ok', ts: new Date().toISOString() }));

// ── Start server ──────────────────────────────────────────────────────────────
const PORT = process.env.PORT || 4000;
app.listen(PORT, () => log.info('startup', `Proxy running on port ${PORT}`, { port: PORT }));

module.exports = app; // for testing
