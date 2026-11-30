import { beforeEach, describe, expect, it, vi } from "vitest";

import createMockRes from "test-utils/create-mock-res";

const { httpProxy, getServiceWidget, cache, logger } = vi.hoisted(() => {
  const store = new Map();

  return {
    httpProxy: vi.fn(),
    getServiceWidget: vi.fn(),
    cache: {
      get: vi.fn((k) => store.get(k)),
      put: vi.fn((k, v) => store.set(k, v)),
      del: vi.fn((k) => store.delete(k)),
      _reset: () => store.clear(),
    },
    logger: {
      debug: vi.fn(),
      error: vi.fn(),
    },
  };
});

vi.mock("utils/logger", () => ({
  default: () => logger,
}));

vi.mock("utils/config/service-helpers", () => ({
  default: getServiceWidget,
}));

vi.mock("utils/proxy/http", () => ({
  httpProxy,
}));

vi.mock("memory-cache", () => ({
  default: cache,
  ...cache,
}));

vi.mock("widgets/widgets", () => ({
  default: {
    kavita: {
      api: "{url}/{endpoint}",
    },
  },
}));

import kavitaProxyHandler from "./proxy";

describe("widgets/kavita/proxy", () => {
  beforeEach(() => {
    vi.clearAllMocks();
    cache._reset();
  });

  it("logs in and returns server stats", async () => {
    getServiceWidget.mockResolvedValue({ type: "kavita", url: "http://kv", username: "u", password: "p" });

    httpProxy
      .mockResolvedValueOnce([200, "application/json", Buffer.from(JSON.stringify({ token: "tok" }))])
      .mockResolvedValueOnce([
        200,
        "application/json",
        Buffer.from(JSON.stringify({ seriesCount: 5, totalFiles: 100 })),
      ]);

    const req = { query: { group: "g", service: "svc", index: "0" } };
    const res = createMockRes();

    await kavitaProxyHandler(req, res);

    expect(httpProxy).toHaveBeenCalledTimes(2);
    expect(res.statusCode).toBe(200);
    expect(res.body).toEqual({ seriesCount: 5, totalFiles: 100 });
  });

  it("retries after a 401 by obtaining a new session token", async () => {
    cache.put("kavitaProxyHandler__sessionToken.svc", "old");

    getServiceWidget.mockResolvedValue({ type: "kavita", url: "http://kv", username: "u", password: "p" });

    httpProxy
      .mockResolvedValueOnce([401, "application/json", Buffer.from("{}")])
      .mockResolvedValueOnce([200, "application/json", Buffer.from(JSON.stringify({ token: "newtok" }))])
      .mockResolvedValueOnce([200, "application/json", Buffer.from(JSON.stringify({ seriesCount: 1, totalFiles: 2 }))]);

    const req = { query: { group: "g", service: "svc", index: "0" } };
    const res = createMockRes();

    await kavitaProxyHandler(req, res);

    const loginCalls = httpProxy.mock.calls.filter(([url]) => url.toString().includes("Account/login"));
    expect(loginCalls).toHaveLength(1);
    expect(res.body).toEqual({ seriesCount: 1, totalFiles: 2 });
  });

  const ok = (body) => [200, "application/json", Buffer.from(JSON.stringify(body))];

  it("returns an error status instead of empty fields when stats cannot be loaded", async () => {
    getServiceWidget.mockResolvedValue({ type: "kavita", url: "http://kv", username: "u", password: "p" });
    httpProxy
      .mockResolvedValueOnce(ok({ token: "tok" }))
      .mockResolvedValueOnce([500, "application/json", Buffer.from("boom")]);

    const res = createMockRes();
    await kavitaProxyHandler({ query: { group: "g", service: "svc", index: "0" } }, res);

    expect(res.statusCode).toBe(500);
    expect(res.body.error.message).toBeDefined();
  });

  it("returns the extended stats", async () => {
    getServiceWidget.mockResolvedValue({ type: "kavita", url: "http://kv", username: "u", password: "p" });
    httpProxy
      .mockResolvedValueOnce(ok({ token: "tok" }))
      .mockResolvedValueOnce(ok({ seriesCount: 1, totalSize: 99, totalReadingTime: 4, ignored: true }));

    const res = createMockRes();
    await kavitaProxyHandler({ query: { group: "g", service: "svc", index: "0" } }, res);

    expect(res.body).toMatchObject({ seriesCount: 1, totalSize: 99, totalReadingTime: 4 });
    expect(res.body.ignored).toBeUndefined();
  });

  it("returns the server version", async () => {
    getServiceWidget.mockResolvedValue({ type: "kavita", url: "http://kv", username: "u", password: "p" });
    httpProxy.mockResolvedValueOnce(ok({ token: "tok" })).mockResolvedValueOnce(ok({ kavitaVersion: "0.8.1" }));

    const res = createMockRes();
    await kavitaProxyHandler({ query: { group: "g", service: "svc", index: "0", endpoint: "version" } }, res);

    expect(res.body).toEqual({ version: "0.8.1" });
  });

  it("reports an available update, and none for an empty response", async () => {
    getServiceWidget.mockResolvedValue({ type: "kavita", url: "http://kv", username: "u", password: "p" });
    httpProxy
      .mockResolvedValueOnce(ok({ token: "tok" }))
      .mockResolvedValueOnce(ok({ isReleaseNewer: true, updateVersion: "0.9.0" }))
      .mockResolvedValueOnce([200, "application/json", Buffer.from("")]);

    const query = { group: "g", service: "svc", index: "0", endpoint: "update" };
    const first = createMockRes();
    await kavitaProxyHandler({ query }, first);
    expect(first.body).toEqual({ updateAvailable: true, updateVersion: "0.9.0" });

    const second = createMockRes();
    await kavitaProxyHandler({ query }, second);
    expect(second.body).toEqual({ updateAvailable: false, updateVersion: undefined });
  });

  it("fails when login does not return a token", async () => {
    getServiceWidget.mockResolvedValue({ type: "kavita", url: "http://kv", username: "u", password: "bad" });
    httpProxy.mockResolvedValue([401, "text/plain", Buffer.from("Invalid")]);

    const res = createMockRes();
    await kavitaProxyHandler({ query: { group: "g", service: "svc", index: "0" } }, res);

    expect(res.statusCode).toBe(401);
  });

  it("names the HTTP status and hints at the admin role when Kavita refuses access", async () => {
    getServiceWidget.mockResolvedValue({ type: "kavita", url: "http://kv", username: "u", password: "p" });
    httpProxy
      .mockResolvedValueOnce(ok({ token: "tok" }))
      .mockResolvedValueOnce([403, "application/json", Buffer.from("{}")])
      .mockResolvedValueOnce(ok({ token: "tok2" }))
      .mockResolvedValueOnce([403, "application/json", Buffer.from("{}")]);

    const res = createMockRes();
    await kavitaProxyHandler({ query: { group: "g", service: "svc", index: "0" } }, res);

    expect(res.statusCode).toBe(403);
    expect(res.body.error.message).toContain("HTTP 403");
    expect(res.body.error.message).toContain("admin role");
  });

  it("shows the reason when Kavita cannot be reached at all", async () => {
    getServiceWidget.mockResolvedValue({ type: "kavita", url: "http://kv", username: "u", password: "p" });
    const unreachable = [500, "application/json", { error: { message: "connect ECONNREFUSED 10.0.0.5:5000" } }, null];
    httpProxy.mockResolvedValue(unreachable);

    const res = createMockRes();
    await kavitaProxyHandler({ query: { group: "g", service: "svc", index: "0" } }, res);

    expect(res.statusCode).toBe(500);
    expect(res.body.error.message).toContain("ECONNREFUSED");
  });
});
