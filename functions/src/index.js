const functions = require("firebase-functions/v1");
const admin = require("firebase-admin");
const axios = require("axios");

admin.initializeApp();

// Block localhost/private IPs to prevent SSRF
function isAllowedHost(url) {
  try {
    const hostname = new URL(url).hostname.toLowerCase();
    const blocked = [
      "localhost", "127.0.0.1", "::1", "0.0.0.0",
      "10.", "192.168.", "172.16.", "172.17.", "172.18.", "172.19.", "172.20.",
      "172.21.", "172.22.", "172.23.", "172.24.", "172.25.", "172.26.", "172.27.",
      "172.28.", "172.29.", "172.30.", "172.31.",
    ];
    return !blocked.some((b) => hostname === b || hostname.startsWith(b));
  } catch {
    return false;
  }
}

exports.proxyManifest = functions.https.onCall(async (data, context) => {
  const { manifestUrl } = data;
  if (!manifestUrl) throw new functions.https.HttpsError("invalid-argument", "manifestUrl required");
  if (!isAllowedHost(manifestUrl)) throw new functions.https.HttpsError("permission-denied", "URL not allowed");
  const response = await axios.get(manifestUrl, { timeout: 10000 });
  return response.data;
});

exports.proxyResource = functions.https.onCall(async (data, context) => {
  const { baseUrl, path } = data;
  const url = baseUrl.replace(/\/$/, "") + "/" + path.replace(/^\//, "");
  if (!isAllowedHost(url)) throw new functions.https.HttpsError("permission-denied", "URL not allowed");
  const response = await axios.get(url, { timeout: 15000 });
  return response.data;
});

exports.healthCheckAddon = functions.https.onCall(async (data, context) => {
  const { manifestUrl } = data;
  if (!isAllowedHost(manifestUrl)) throw new functions.https.HttpsError("permission-denied", "URL not allowed");
  try {
    await axios.get(manifestUrl, { timeout: 5000 });
    return { status: "healthy" };
  } catch {
    return { status: "unhealthy" };
  }
});