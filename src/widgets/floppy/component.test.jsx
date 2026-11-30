// @vitest-environment jsdom

import { screen } from "@testing-library/react";
import { beforeEach, describe, expect, it, vi } from "vitest";

import { renderWithProviders } from "test-utils/render-with-providers";

const { useWidgetAPI } = vi.hoisted(() => ({ useWidgetAPI: vi.fn() }));
vi.mock("utils/proxy/use-widget-api", () => ({ default: useWidgetAPI }));

import Component from "./component";

const service = (widget = {}) => ({ widget: { type: "floppy", url: "http://x", ...widget } });
const options = { settings: { hideErrors: false } };

describe("widgets/floppy/component", () => {
  beforeEach(() => {
    vi.clearAllMocks();
  });

  it("renders placeholders while loading", () => {
    useWidgetAPI.mockReturnValue({ data: undefined, error: undefined });

    const { container } = renderWithProviders(<Component service={service()} />, options);

    expect(container.querySelectorAll(".service-block")).toHaveLength(4);
    expect(screen.getByText("floppy.total")).toBeInTheDocument();
    expect(screen.getByText("floppy.hours")).toBeInTheDocument();
  });

  it("renders error UI when the statistics request fails", () => {
    useWidgetAPI.mockReturnValue({ data: undefined, error: { message: "nope" } });

    renderWithProviders(<Component service={service()} />, options);

    expect(screen.getAllByText(/widget\.api_error/i).length).toBeGreaterThan(0);
    expect(screen.getByText("nope")).toBeInTheDocument();
  });

  it("renders the default fields", () => {
    useWidgetAPI.mockReturnValue({
      data: { building: false, total: 12, tv: 5, movie: 7, hours: 40 },
      error: undefined,
    });

    renderWithProviders(<Component service={service()} />, options);

    expect(screen.getByText("12")).toBeInTheDocument();
    expect(screen.getByText("5")).toBeInTheDocument();
    expect(screen.getByText("7")).toBeInTheDocument();
    expect(screen.getByText("40 floppy.hours_unit")).toBeInTheDocument();
  });

  it("shows dashes while the statistics are being built", () => {
    useWidgetAPI.mockReturnValue({ data: { building: true, total: 0, tv: 0, movie: 0, hours: 0 }, error: undefined });

    renderWithProviders(<Component service={service()} />, options);

    expect(screen.getAllByText("—")).toHaveLength(4);
  });

  it("shows a dash instead of a raw placeholder when a value is missing", () => {
    useWidgetAPI.mockReturnValue({ data: { building: false }, error: undefined });

    renderWithProviders(<Component service={service()} />, options);

    expect(screen.getAllByText("—")).toHaveLength(4);
    expect(screen.queryByText(/value, number/)).not.toBeInTheDocument();
  });

  it("requests the version only when the field is used", () => {
    useWidgetAPI.mockImplementation((_widget, endpoint) =>
      endpoint === "info" ? { data: { version: "1.2.3" } } : { data: { building: false, total: 1 } },
    );

    renderWithProviders(<Component service={service({ fields: ["total", "version"] })} />, options);

    expect(screen.getByText("1.2.3")).toBeInTheDocument();
    expect(useWidgetAPI).toHaveBeenCalledWith(expect.anything(), "info");
  });

  it("does not request the version by default", () => {
    useWidgetAPI.mockReturnValue({ data: { building: false, total: 1 }, error: undefined });

    renderWithProviders(<Component service={service()} />, options);

    expect(useWidgetAPI).not.toHaveBeenCalledWith(expect.anything(), "info");
  });
});
