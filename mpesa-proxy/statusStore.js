// Simple file-based status store for demo reliability
const fs = require('fs');
const path = require('path');
const STORE_FILE = path.join(__dirname, 'mpesa-status.json');

function loadStore() {
  try {
    return JSON.parse(fs.readFileSync(STORE_FILE, 'utf8'));
  } catch {
    return {};
  }
}

function saveStore(store) {
  fs.writeFileSync(STORE_FILE, JSON.stringify(store, null, 2), 'utf8');
}

function setStatus(checkoutRequestId, status, raw) {
  const store = loadStore();
  store[checkoutRequestId] = { status, raw, updated: new Date().toISOString() };
  saveStore(store);
}

function getStatus(checkoutRequestId) {
  const store = loadStore();
  return store[checkoutRequestId] || null;
}

module.exports = { setStatus, getStatus };
