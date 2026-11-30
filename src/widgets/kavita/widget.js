import kavitaProxyHandler from "./proxy";

const widget = {
  api: "{url}/api/{endpoint}",
  proxyHandler: kavitaProxyHandler,
  mappings: {
    info: {
      endpoint: "info",
    },
    version: {
      endpoint: "version",
    },
    update: {
      endpoint: "update",
    },
  },
};

export default widget;
