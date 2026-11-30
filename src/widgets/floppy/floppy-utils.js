import { asJson } from "utils/proxy/api-helpers";

export const MEDIA_FIELDS = ["movie", "tv", "anime", "game", "book"];

const isNumber = (value) => typeof value === "number" && Number.isFinite(value);

// Reduces the full statistics dashboard payload to the few numbers the widget shows.
export function summarizeStatistics(data) {
  const statistics = data?.statistics;
  const counts = statistics?.media_count;
  const minutes = statistics?.minutes_per_media_type;

  const result = { building: Boolean(data?.building) };

  if (counts && typeof counts === "object") {
    result.total = isNumber(counts.total) ? counts.total : undefined;
    for (const type of MEDIA_FIELDS) {
      result[type] = isNumber(counts[type]) ? counts[type] : undefined;
    }
  }

  if (minutes && typeof minutes === "object") {
    const values = Object.values(minutes).filter(isNumber);
    result.hours = values.reduce((sum, value) => sum + value, 0) / 60;
  }

  return result;
}

// The proxy hands over the raw response body, which is a Buffer rather than an object.
export function summarizeStatisticsResponse(body) {
  let data = body;
  try {
    data = asJson(body);
  } catch {
    data = undefined;
  }
  return summarizeStatistics(data);
}

export function isNumeric(value) {
  return isNumber(value);
}
