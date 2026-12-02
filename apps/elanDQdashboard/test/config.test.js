const test = require("node:test");
const assert = require("node:assert/strict");
const { dashboardConfig } = require("../config");

test("uses the current origin and default catalogue schema", () => {
  assert.deepEqual(
    dashboardConfig({ search: "", origin: "https://example.test" }),
    {
      schema: "catalogue-demo",
      graphqlUrl: "/catalogue-demo/graphql",
      catalogueUrl: "https://example.test",
    }
  );
});

test("uses the catalogue schema passed by navigation without changing origin", () => {
  assert.deepEqual(
    dashboardConfig({
      search: "?schema=My%20catalogue%2F2026",
      origin: "https://example.test",
    }),
    {
      schema: "My catalogue/2026",
      graphqlUrl: "/My%20catalogue%2F2026/graphql",
      catalogueUrl: "https://example.test",
    }
  );
});
