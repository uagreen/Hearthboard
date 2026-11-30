import credentialedProxyHandler from "utils/proxy/handlers/credentialed";
import widgets from "widgets/widgets";

import { summarizeStatistics } from "./floppy-utils";

export default async function floppyProxyHandler(req, res) {
  const { endpoint } = req.query;

  // the statistics payload is the whole web dashboard: only pass on what the widget shows
  if (endpoint === widgets.floppy.mappings.statistics.endpoint) {
    return credentialedProxyHandler(req, res, summarizeStatistics);
  }

  return credentialedProxyHandler(req, res);
}
