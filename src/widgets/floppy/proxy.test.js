import { beforeEach, describe, expect, it, vi } from "vitest";

const { credentialedProxyHandler } = vi.hoisted(() => ({ credentialedProxyHandler: vi.fn() }));

vi.mock("utils/proxy/handlers/credentialed", () => ({ default: credentialedProxyHandler }));

vi.mock("widgets/widgets", () => ({
  default: { floppy: { mappings: { statistics: { endpoint: "statistics/overview/?x=1" } } } },
}));

import { summarizeStatisticsResponse } from "./floppy-utils";
import floppyProxyHandler from "./proxy";

describe("widgets/floppy/proxy", () => {
  beforeEach(() => {
    vi.clearAllMocks();
  });

  it("summarizes the statistics endpoint", async () => {
    const req = { query: { endpoint: "statistics/overview/?x=1" } };
    const res = {};

    await floppyProxyHandler(req, res);

    expect(credentialedProxyHandler).toHaveBeenCalledWith(req, res, summarizeStatisticsResponse);
  });

  it("passes other endpoints through untouched", async () => {
    const req = { query: { endpoint: "info/" } };
    const res = {};

    await floppyProxyHandler(req, res);

    expect(credentialedProxyHandler).toHaveBeenCalledWith(req, res);
  });
});
