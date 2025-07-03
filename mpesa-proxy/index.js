require('dotenv').config();
const express = require('express');
const bodyParser = require('body-parser');
const fetch = require('node-fetch');

const app = express();
app.use(bodyParser.json());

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
  }
};

function getMpesaConfig(providerId) {
  return configs[providerId] || configs['mpesa_tz'];
}

// Helper: Get OAuth token
async function getToken(cfg) {
  const url = `${cfg.baseUrl}/oauth/v1/generate?grant_type=client_credentials`;
  const res = await fetch(url, {
    headers: {
      Authorization: 'Basic ' + Buffer.from(cfg.consumerKey + ':' + cfg.consumerSecret).toString('base64'),
    },
  });
  if (!res.ok) throw new Error('Failed to get OAuth token');
  const data = await res.json();
  return data.access_token;
}

// Helper: Send STK Push
async function sendStkPush(cfg, token, phone, amount, ref) {
  const timestamp = new Date().toISOString().replace(/[-T:Z.]/g, '').slice(0, 14);
  const password = Buffer.from(cfg.shortcode + cfg.passkey + timestamp).toString('base64');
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
    headers: {
      Authorization: 'Bearer ' + token,
      'Content-Type': 'application/json',
    },
    body: JSON.stringify(body),
  });
  const data = await res.json();
  if (!res.ok) throw new Error(data.errorMessage || 'STK Push failed');
  return data;
}

app.post('/api/stk-push', async (req, res) => {
  const { phone, amount, ref, providerId } = req.body;
  const cfg = getMpesaConfig(providerId);
  try {
    const token = await getToken(cfg);
    const result = await sendStkPush(cfg, token, phone, amount, ref);
    // Always return CheckoutRequestID for polling
    let checkoutRequestId = result.CheckoutRequestID || result.CheckoutRequestID || result.checkoutRequestID;
    // Vodacom returns 'output_TransactionID' or similar, but for polling we need a consistent field
    if (!checkoutRequestId && result.output_TransactionID) {
      checkoutRequestId = result.output_TransactionID;
    }
    res.json({ ...result, checkoutRequestId });
  } catch (e) {
    res.status(500).send(e.message || 'Proxy error');
  }
});

const { setStatus, getStatus } = require('./statusStore');

app.post('/api/callback', (req, res) => {
  // Safaricom and Vodacom callbacks include CheckoutRequestID and ResultCode/ResultDesc
  const body = req.body;
  let checkoutRequestId = '';
  let status = 'pending';
  if (body.Body && body.Body.stkCallback) {
    // Safaricom style
    checkoutRequestId = body.Body.stkCallback.CheckoutRequestID;
    status = body.Body.stkCallback.ResultCode === 0 ? 'success' : 'failed';
  } else if (body.CheckoutRequestID) {
    // Vodacom or custom
    checkoutRequestId = body.CheckoutRequestID;
    status = body.ResultCode === 0 ? 'success' : 'failed';
  }
  if (checkoutRequestId) {
    setStatus(checkoutRequestId, status, body);
    console.log('Saved status for', checkoutRequestId, status);
  } else {
    console.log('Callback missing CheckoutRequestID:', JSON.stringify(body));
  }
  res.sendStatus(200);
});

// Status endpoint
app.post('/api/status', (req, res) => {
  const { checkoutRequestId } = req.body;
  if (!checkoutRequestId) return res.status(400).json({ error: 'Missing checkoutRequestId' });
  const status = getStatus(checkoutRequestId);
  if (!status) return res.status(404).json({ status: 'pending' });
  res.json(status);
});

const PORT = process.env.PORT || 4000;
app.listen(PORT, () => console.log(`Proxy running on port ${PORT}`));
