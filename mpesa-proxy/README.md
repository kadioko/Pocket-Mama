# PocketMama M-Pesa Proxy

This backend proxy enables secure M-Pesa (Vodacom Tanzania and Safaricom Kenya) payments for the PocketMama app.

## Setup

1. **Install dependencies:**
   ```sh
   npm install express body-parser node-fetch dotenv
   ```
2. **Configure .env:**
   - Copy `.env` from this repo or use the template below.
   - Fill in your credentials for both Tanzania and Kenya.
3. **Run the proxy:**
   ```sh
   node index.js
   ```
4. **Expose to the internet:**
   - Use [ngrok](https://ngrok.com/) or similar:
     ```sh
     ngrok http 4000
     ```
   - Update your Expo app's `API_URL` to the public ngrok URL.

## .env Template
```
# Tanzania (Vodacom)
MPESA_TZ_CONSUMER_KEY=your_tz_consumer_key
MPESA_TZ_CONSUMER_SECRET=your_tz_consumer_secret
MPESA_TZ_SHORTCODE=your_tz_shortcode
MPESA_TZ_PASSKEY=your_tz_passkey
MPESA_TZ_BASE_URL=https://vodacom-mpesa-api-url
MPESA_TZ_CALLBACK_URL=https://your-ngrok-url/api/callback

# Kenya (Safaricom)
MPESA_KE_CONSUMER_KEY=your_ke_consumer_key
MPESA_KE_CONSUMER_SECRET=your_ke_consumer_secret
MPESA_KE_SHORTCODE=your_ke_shortcode
MPESA_KE_PASSKEY=your_ke_passkey
MPESA_KE_BASE_URL=https://sandbox.safaricom.co.ke
MPESA_KE_CALLBACK_URL=https://your-ngrok-url/api/callback

PORT=4000
```

## Endpoints
- `POST /api/stk-push` — Initiate payment (requires `providerId`)
- `POST /api/callback` — M-Pesa async callback

## Extending
- Add more providers by extending the `configs` object in `index.js`.
- Implement payment status query as needed.
