const fs = require('fs/promises');
const path = require('path');

const STORE_FILE = path.join(__dirname, 'mpesa-status.json');

async function loadStore() {
  try {
    const raw = await fs.readFile(STORE_FILE, 'utf8');
    return JSON.parse(raw);
  } catch (err) {
    if (err.code !== 'ENOENT') {
      console.error(JSON.stringify({ level: 'error', msg: 'Failed to load status store', error: err.message }));
    }
    return {};
  }
}

async function saveStore(store) {
  await fs.writeFile(STORE_FILE, JSON.stringify(store, null, 2), 'utf8');
}

async function setStatus(checkoutRequestId, status, raw) {
  const store = await loadStore();
  store[checkoutRequestId] = { status, raw, updated: new Date().toISOString() };
  await saveStore(store);
}

async function getStatus(checkoutRequestId) {
  const store = await loadStore();
  return store[checkoutRequestId] || null;
}

module.exports = { setStatus, getStatus };
