const functions = require("firebase-functions/v1");
const admin = require("firebase-admin");
const axios = require("axios");

admin.initializeApp();

const MAX_RESPONSE_BYTES = 5 * 1024 * 1024;
const REQUEST_TIMEOUT = 15000;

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

function corsHeaders(origin) {
  return {
    "Access-Control-Allow-Origin": origin || "*",
    "Access-Control-Allow-Methods": "GET, POST, OPTIONS",
    "Access-Control-Allow-Headers": "Authorization, Content-Type",
    "Access-Control-Max-Age": "3600",
  };
}

async function requireAuth(req) {
  const authHeader = req.headers.authorization || "";
  const match = authHeader.match(/^Bearer\s+(.+)$/);
  if (!match) throw new Error("Unauthorized: missing bearer token");
  const decoded = await admin.auth().verifyIdToken(match[1]);
  return decoded.uid;
}

function json(res, data, status = 200, origin = "*") {
  res.set(corsHeaders(origin));
  res.set("Content-Type", "application/json");
  res.status(status).send(JSON.stringify(data));
}

function error(res, message, status = 400, origin = "*") {
  json(res, { error: message }, status, origin);
}

async function fetchProxy(url, origin = "*", timeout = REQUEST_TIMEOUT) {
  if (!isAllowedHost(url)) {
    throw { status: 403, message: "URL not allowed" };
  }
  const response = await axios.get(url, {
    timeout,
    maxContentLength: MAX_RESPONSE_BYTES,
    maxBodyLength: MAX_RESPONSE_BYTES,
    responseType: "text",
  });
  return response.data;
}

// Single add-on proxy that routes manifest / catalog / meta / stream / subtitles / health.
// All calls require a valid Firebase ID token in the Authorization header.
exports.addonProxy = functions.https.onRequest(async (req, res) => {
  const origin = req.headers.origin || "*";
  res.set(corsHeaders(origin));

  if (req.method === "OPTIONS") {
    res.status(204).end();
    return;
  }

  if (req.method !== "GET") {
    error(res, "Method not allowed", 405, origin);
    return;
  }

  let uid;
  try {
    uid = await requireAuth(req);
  } catch {
    error(res, "Unauthorized", 401, origin);
    return;
  }

  const { path = "" } = req.query;
  const segments = String(path)
    .split("/")
    .filter(Boolean);

  const [resource] = segments;

  try {
    if (resource === "manifest") {
      const { url } = req.query;
      if (!url) {
        error(res, "url query required", 400, origin);
        return;
      }
      const data = await fetchProxy(url, origin);
      json(res, data, 200, origin);
      return;
    }

    if (resource === "health") {
      const { url } = req.query;
      if (!url) {
        error(res, "url query required", 400, origin);
        return;
      }
      try {
        await fetchProxy(url, origin, 5000);
        json(res, { status: "healthy" }, 200, origin);
      } catch {
        json(res, { status: "unhealthy" }, 200, origin);
      }
      return;
    }

    const baseUrl = req.query.baseUrl;
    const type = req.query.type;
    const id = req.query.id;
    if (!baseUrl || !type || !id) {
      error(res, "baseUrl, type and id query required", 400, origin);
      return;
    }

    const cleanBase = baseUrl.replace(/\/$/, "");
    let target;
    if (resource === "catalog") {
      target = `${cleanBase}/catalog/${type}/${id}.json`;
    } else if (resource === "meta") {
      target = `${cleanBase}/meta/${type}/${id}.json`;
    } else if (resource === "stream") {
      target = `${cleanBase}/stream/${type}/${id}.json`;
    } else if (resource === "subtitles") {
      target = `${cleanBase}/subtitles/${type}/${id}.json`;
    } else {
      error(res, "Unknown resource. Use manifest, catalog, meta, stream, subtitles or health", 400, origin);
      return;
    }

    const data = await fetchProxy(target, origin);
    json(res, data, 200, origin);
  } catch (err) {
    const status = err && err.status ? err.status : 502;
    const message = err && err.message ? err.message : "Upstream request failed";
    error(res, message, status, origin);
  }
});
