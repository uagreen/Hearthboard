import { summarizeStatisticsResponse } from "./floppy-utils";

import credentialedProxyHandler from "utils/proxy/handlers/credentialed";
import widgets from "widgets/widgets";

export default async function floppyProxyHandler(req, res) {
  const { endpoint } = req.query;

  // the statistics payload is the whole web dashboard: only pass on what the widget shows
  if (endpoint === widgets.floppy.mappings.statistics.endpoint) {
    return credentialedProxyHandler(req, res, summarizeStatisticsResponse);
  }

  return credentialedProxyHandler(req, res);
}
