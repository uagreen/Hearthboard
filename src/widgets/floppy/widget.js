import floppyProxyHandler from "./proxy";

const widget = {
  api: "{url}/api/v1/{endpoint}",
  proxyHandler: floppyProxyHandler,

  mappings: {
    info: {
      endpoint: "info/",
      validate: ["version"],
    },
    statistics: {
      // all-time totals, without the comparison block the dashboard also builds
      endpoint: "statistics/overview/?start_date=all&end_date=all&compare=none",
      validate: ["statistics"],
    },
  },
};

export default widget;
