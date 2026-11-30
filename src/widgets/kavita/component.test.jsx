// @vitest-environment jsdom

import { screen } from "@testing-library/react";
import { beforeEach, describe, expect, it, vi } from "vitest";

import { renderWithProviders } from "test-utils/render-with-providers";

const { useWidgetAPI } = vi.hoisted(() => ({ useWidgetAPI: vi.fn() }));
vi.mock("utils/proxy/use-widget-api", () => ({ default: useWidgetAPI }));

import Component from "./component";

describe("widgets/kavita/component", () => {
  beforeEach(() => {
    vi.clearAllMocks();
  });

  it("renders placeholders while loading", () => {
    useWidgetAPI.mockReturnValue({ data: undefined, error: undefined });

    const { container } = renderWithProviders(<Component service={{ widget: { type: "kavita", url: "http://x" } }} />, {
      settings: { hideErrors: false },
    });

    expect(container.querySelectorAll(".service-block")).toHaveLength(2);
    expect(screen.getByText("kavita.seriesCount")).toBeInTheDocument();
    expect(screen.getByText("kavita.totalFiles")).toBeInTheDocument();
  });

  it("renders error UI when widget API errors", () => {
    useWidgetAPI.mockReturnValue({ data: undefined, error: { message: "nope" } });

    renderWithProviders(<Component service={{ widget: { type: "kavita", url: "http://x" } }} />, {
      settings: { hideErrors: false },
    });

    expect(screen.getAllByText(/widget\.api_error/i).length).toBeGreaterThan(0);
    expect(screen.getByText("nope")).toBeInTheDocument();
  });

  it("renders counts when loaded", () => {
    useWidgetAPI.mockReturnValue({ data: { seriesCount: 12, totalFiles: 34 }, error: undefined });

    renderWithProviders(<Component service={{ widget: { type: "kavita", url: "http://x" } }} />, {
      settings: { hideErrors: false },
    });

    expect(screen.getByText("12")).toBeInTheDocument();
    expect(screen.getByText("34")).toBeInTheDocument();
  });

  it("shows a dash instead of a raw placeholder when a value is missing", () => {
    useWidgetAPI.mockReturnValue({ data: {}, error: undefined });

    renderWithProviders(<Component service={{ widget: { type: "kavita", url: "http://x" } }} />, {
      settings: { hideErrors: false },
    });

    expect(screen.getAllByText("—")).toHaveLength(2);
    expect(screen.queryByText(/value, number/)).not.toBeInTheDocument();
  });

  it("renders the extra fields and only requests optional data when needed", () => {
    useWidgetAPI.mockImplementation((widget, endpoint) => {
      if (endpoint === "info") return { data: { totalSize: 1024, totalReadingTime: 7, volumeCount: 3 } };
      if (endpoint === "version") return { data: { version: "0.8.1" } };
      if (endpoint === "update") return { data: { updateAvailable: true, updateVersion: "0.9.0" } };
      return { data: undefined };
    });

    renderWithProviders(
      <Component
        service={{
          widget: {
            type: "kavita",
            url: "http://x",
            fields: ["volumeCount", "totalSize", "totalReadingTime", "version", "update"],
          },
        }}
      />,
      { settings: { hideErrors: false } },
    );

    expect(screen.getByText("0.8.1")).toBeInTheDocument();
    expect(screen.getByText("kavita.update_available")).toBeInTheDocument();
    expect(useWidgetAPI).toHaveBeenCalledWith(expect.anything(), "version");
    expect(useWidgetAPI).toHaveBeenCalledWith(expect.anything(), "update");
  });

  it("does not request optional data by default", () => {
    useWidgetAPI.mockReturnValue({ data: { seriesCount: 1, totalFiles: 2 }, error: undefined });

    renderWithProviders(<Component service={{ widget: { type: "kavita", url: "http://x" } }} />, {
      settings: { hideErrors: false },
    });

    expect(useWidgetAPI).not.toHaveBeenCalledWith(expect.anything(), "version");
    expect(useWidgetAPI).not.toHaveBeenCalledWith(expect.anything(), "update");
  });
});
