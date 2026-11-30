import cache from "memory-cache";

import getServiceWidget from "utils/config/service-helpers";
import createLogger from "utils/logger";
import { formatApiCall } from "utils/proxy/api-helpers";
import { httpProxy } from "utils/proxy/http";
import widgets from "widgets/widgets";

const proxyName = "kavitaProxyHandler";
const sessionTokenCacheKey = `${proxyName}__sessionToken`;
const logger = createLogger(proxyName);

async function login(widget, service) {
  const endpoint = "Account/login";
  const api = widgets?.[widget.type]?.api;
  const loginUrl = new URL(formatApiCall(api, { endpoint, ...widget }));
  const loginBody = {
    username: "",
    password: "",
    apiKey: "",
  };
  if (widget.username && widget.password) {
    loginBody.username = widget.username;
    loginBody.password = widget.password;
  } else if (widget.key) {
    loginBody.apiKey = widget.key;
  }
  const headers = { "Content-Type": "application/json", accept: "text/plain" };

  const [, , data] = await httpProxy(loginUrl, {
    method: "POST",
    body: JSON.stringify(loginBody),
    headers,
  });

  try {
    const { token: accessToken } = JSON.parse(data.toString());
    cache.put(`${sessionTokenCacheKey}.${service}`, accessToken);
    return { accessToken };
  } catch (e) {
    logger.error("Unable to login to Kavita API: %s", e);
  }

  return { accessToken: undefined };
}

// httpProxy answers a network failure (refused connection, DNS, TLS, timeout) with status 500
// and an object holding the reason; a response from Kavita itself is a Buffer.
function errorDetail(data) {
  if (data && !Buffer.isBuffer(data) && typeof data === "object") {
    const message = data.error?.message;
    if (typeof message === "string" && message) return message;
  }
  return undefined;
}

async function apiCall(widget, endpoint, service) {
  const key = `${sessionTokenCacheKey}.${service}`;
  const headers = {
    "content-type": "application/json",
    Authorization: `Bearer ${cache.get(key)}`,
  };

  const url = new URL(formatApiCall(widgets[widget.type].api, { endpoint, ...widget }));
  const method = "GET";

  let [status, contentType, data, responseHeaders] = await httpProxy(url, {
    method,
    headers,
  });

  if (status === 401 || status === 403) {
    logger.debug("Kavita API rejected the request, attempting to obtain new session token");
    const { accessToken } = await login(widget, service);
    if (!accessToken) {
      return { status, contentType, data: null, responseHeaders };
    }
    headers.Authorization = `Bearer ${accessToken}`;

    // retry the request, now with the new session token
    [status, contentType, data, responseHeaders] = await httpProxy(url, {
      method,
      headers,
    });
  }

  if (status !== 200 && status !== 204) {
    logger.error("Error getting data from Kavita: %s status %d. Data: %s", url, status, data);
    return { status, contentType, data: null, responseHeaders, detail: errorDetail(data) };
  }

  // some endpoints (e.g. Server/check-update) answer with an empty body
  const text = data ? data.toString() : "";
  if (!text) {
    return { status, contentType, data: null, responseHeaders };
  }

  try {
    return { status, contentType, data: JSON.parse(text), responseHeaders };
  } catch (e) {
    logger.error("Unable to parse the response from Kavita: %s. %s", url, e);
    return { status: 500, contentType, data: null, responseHeaders };
  }
}

const STATS_FIELDS = [
  "seriesCount",
  "volumeCount",
  "chapterCount",
  "totalFiles",
  "totalSize",
  "totalGenres",
  "totalTags",
  "totalPeople",
  "totalReadingTime",
];

function failureMessage(status, detail) {
  const base = status ? `Error getting data from Kavita (HTTP ${status})` : "Error getting data from Kavita";
  if (status === 401 || status === 403) {
    return `${base}: check the login or API key, and that the account has the admin role`;
  }
  return detail ? `${base}: ${detail}` : base;
}

function failure(res, status, detail) {
  return res.status(status && status !== 200 ? status : 500).json({
    error: { message: failureMessage(status, detail), status },
  });
}

export default async function KavitaProxyHandler(req, res) {
  const { group, service, index, endpoint = "info" } = req.query;

  if (!group || !service) {
    logger.debug("Invalid or missing service '%s' or group '%s'", service, group);
    return res.status(400).json({ error: "Invalid proxy service type" });
  }

  const widget = await getServiceWidget(group, service, index);
  if (!widget) {
    logger.debug("Invalid or missing widget for service '%s' in group '%s'", service, group);
    return res.status(400).json({ error: "Invalid proxy service type" });
  }

  if (!cache.get(`${sessionTokenCacheKey}.${service}`)) {
    await login(widget, service);
  }

  if (endpoint === "version") {
    const { status, data, detail } = await apiCall(widget, "Server/server-info-slim", service);
    if (!data) return failure(res, status, detail);
    return res.status(200).send({ version: data.kavitaVersion });
  }

  if (endpoint === "update") {
    const { status, data, detail } = await apiCall(widget, "Server/check-update", service);
    if (status !== 200 && status !== 204) return failure(res, status, detail);
    return res.status(200).send({
      updateAvailable: Boolean(data?.isReleaseNewer),
      updateVersion: data?.updateVersion,
    });
  }

  const { status, data: statsData, detail } = await apiCall(widget, "Stats/server/stats", service);
  if (!statsData) return failure(res, status, detail);

  return res.status(200).send(Object.fromEntries(STATS_FIELDS.map((field) => [field, statsData[field]])));
}
