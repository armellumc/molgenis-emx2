"use strict";

function dashboardConfig(location) {
  const schema =
    new URLSearchParams(location.search).get("schema") || "catalogue-demo";
  return {
    schema,
    graphqlUrl: `/${encodeURIComponent(schema)}/graphql`,
    catalogueUrl: location.origin,
  };
}

if (typeof module !== "undefined") module.exports = { dashboardConfig };
