"use strict";

const authScreen = document.getElementById("auth-screen");
const workspace = document.getElementById("workspace");
const authForm = document.getElementById("auth-form");
const authStatus = document.getElementById("auth-status");
const password = document.getElementById("auth-password");
const sessionName = document.getElementById("session-name");
const catalogueSelect = document.getElementById("catalogue-filter");
const searchInput = document.getElementById("catalogue-search");
const catalogueStatus = document.getElementById("catalogue-status");
const results = document.getElementById("catalogue-results");
const selectedList = document.getElementById("selected-collections");
const planForm = document.getElementById("reproduce-form");
const planStatus = document.getElementById("plan-status");
const prev = document.getElementById("catalogue-prev");
const next = document.getElementById("catalogue-next");
const selected = new Map();
const pageSize = 20;
let offset = 0;
let count = 0;
let config;
let signedIn = false;
let sessionIdentity = null;
let requestVersion = 0;
let dashboardRequestVersion = 0;

async function graphql(endpoint, query, variables = {}) {
  const response = await fetch(endpoint, {
    method: "POST",
    credentials: "same-origin",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({ query, variables }),
  });
  if (!response.ok)
    throw new Error(`MOLGENIS request failed (HTTP ${response.status}).`);
  const body = await response.json();
  if (body.errors?.length)
    throw new Error(body.errors.map((error) => error.message).join("; "));
  if (!body.data) throw new Error("MOLGENIS returned no data.");
  return body.data;
}

function clearPlan() {
  selected.clear();
  results.replaceChildren();
  selectedList.replaceChildren();
  planForm.reset();
  catalogueSelect.replaceChildren(new Option("All accessible collections", ""));
  offset = 0;
  count = 0;
  prev.disabled = true;
  next.disabled = true;
  catalogueStatus.textContent = "";
  document.getElementById("catalogue-page").textContent = "";
  planStatus.textContent = "";
  renderSelected();
}

function showSignedOut(message, discard = false) {
  signedIn = false;
  requestVersion++;
  dashboardRequestVersion++;
  setDashboardCollections([]);
  document.getElementById("dashboard-refresh").disabled = false;
  if (discard) {
    clearPlan();
    sessionIdentity = null;
  }
  sessionName.textContent = "";
  password.value = "";
  workspace.hidden = true;
  authScreen.hidden = false;
  authForm.hidden = false;
  authStatus.textContent = message;
}

async function checkSession() {
  const { _session } = await graphql("/api/graphql", "{ _session { email } }");
  if (!_session || !_session.email || _session.email === "anonymous") {
    showSignedOut("Sign in with your MOLGENIS account to continue.");
    return false;
  }
  if (sessionIdentity && sessionIdentity !== _session.email) {
    clearPlan();
    setDashboardCollections([]);
  }
  sessionIdentity = _session.email;
  signedIn = true;
  sessionName.textContent = `Signed in: ${_session.email}`;
  authScreen.hidden = true;
  workspace.hidden = false;
  return true;
}

async function startSession() {
  try {
    if (await checkSession())
      await Promise.all([loadCatalogues(), loadDashboardCollections()]);
  } catch (error) {
    showSignedOut(`Unable to check MOLGENIS session: ${error.message}`);
  }
}

authForm.addEventListener("submit", async (event) => {
  event.preventDefault();
  const submit = document.getElementById("auth-submit");
  submit.disabled = true;
  authStatus.textContent = "Signing in…";
  try {
    const result = await graphql(
      "/api/graphql",
      "mutation SignIn($email:String!, $password:String!) { signin(email:$email, password:$password) { status message } }",
      {
        email: document.getElementById("auth-user").value.trim(),
        password: password.value,
      }
    );
    password.value = "";
    if (result.signin?.status !== "SUCCESS")
      throw new Error(result.signin?.message || "Sign-in failed.");
    if (await checkSession())
      await Promise.all([loadCatalogues(), loadDashboardCollections()]);
  } catch (error) {
    password.value = "";
    authStatus.textContent = error.message;
  } finally {
    submit.disabled = false;
  }
});

document.getElementById("signout").addEventListener("click", async (event) => {
  const button = event.currentTarget;
  button.disabled = true;
  try {
    const result = await graphql(
      "/api/graphql",
      "mutation { signout { status message } }"
    );
    if (result.signout?.status !== "SUCCESS")
      throw new Error(result.signout?.message || "Sign-out failed.");
    showSignedOut(
      "Signed out of MOLGENIS. Plans not downloaded have been discarded.",
      true
    );
  } catch (error) {
    window.alert(`Could not sign out: ${error.message}`);
  } finally {
    button.disabled = false;
  }
});

async function loadCatalogues() {
  try {
    const catalogues = [];
    let total;
    do {
      const data = await graphql(
        config.graphqlUrl,
        `
          query Catalogues($limit: Int, $offset: Int) {
            Catalogues(limit: $limit, offset: $offset, orderby: { name: ASC }) {
              id
              name
            }
            Catalogues_agg {
              count
            }
          }
        `,
        { limit: 100, offset: catalogues.length }
      );
      if (
        !Array.isArray(data.Catalogues) ||
        !Number.isInteger(data.Catalogues_agg?.count)
      )
        throw new Error("Catalogue list is incomplete.");
      total = data.Catalogues_agg.count;
      if (!data.Catalogues.length && catalogues.length < total)
        throw new Error("Catalogue pagination returned incomplete results.");
      catalogues.push(...data.Catalogues);
    } while (catalogues.length < total);
    if (!signedIn) return;
    catalogueSelect.replaceChildren(
      new Option("All accessible collections", "")
    );
    catalogues.forEach((item) =>
      catalogueSelect.add(new Option(item.name || item.id, item.id))
    );
    catalogueStatus.textContent =
      "Choose a catalogue or search all collections.";
  } catch (error) {
    catalogueStatus.textContent = `Could not load catalogues: ${error.message}`;
  }
}

async function loadDashboardCollections() {
  const version = ++dashboardRequestVersion;
  const status = document.getElementById("dashboard-status");
  const refresh = document.getElementById("dashboard-refresh");
  refresh.disabled = true;
  status.textContent = "Loading registered collections from MOLGENIS…";
  try {
    const previousIdentity = sessionIdentity;
    if (!(await checkSession()) || version !== dashboardRequestVersion) return;
    if (previousIdentity !== sessionIdentity) {
      setDashboardCollections([]);
      await loadCatalogues();
    }
    const collections = [];
    let total;
    do {
      const data = await graphql(
        config.graphqlUrl,
        `
          query DashboardCollections($limit: Int, $offset: Int) {
            Collections(
              limit: $limit
              offset: $offset
              orderby: { name: ASC }
            ) {
              id
              name
            }
            Collections_agg {
              count
            }
          }
        `,
        { limit: 100, offset: collections.length }
      );
      if (version !== dashboardRequestVersion || !signedIn) return;
      if (
        !Array.isArray(data.Collections) ||
        !Number.isInteger(data.Collections_agg?.count) ||
        data.Collections.some((item) => typeof item.id !== "string" || !item.id)
      ) {
        throw new Error("Collection list is incomplete.");
      }
      total = data.Collections_agg.count;
      if (!data.Collections.length && collections.length < total)
        throw new Error("Collection pagination returned incomplete results.");
      collections.push(...data.Collections);
    } while (collections.length < total);
    setDashboardCollections(collections);
    status.textContent = `${collections.length} registered collection${
      collections.length === 1 ? "" : "s"
    } loaded. All displayed statuses and metrics are simulated.`;
  } catch (error) {
    if (version !== dashboardRequestVersion) return;
    setDashboardCollections([]);
    status.textContent = `Could not load registered collections: ${error.message}`;
  } finally {
    if (version === dashboardRequestVersion) refresh.disabled = false;
  }
}
document
  .getElementById("dashboard-refresh")
  .addEventListener("click", loadDashboardCollections);

function collectionUrl(id) {
  return `${config.catalogueUrl}/all/collections/${encodeURIComponent(id)}`;
}

function renderSelected() {
  selectedList.replaceChildren();
  if (!selected.size) {
    selectedList.textContent = "No collections selected.";
    return;
  }
  selected.forEach((item) => {
    const row = document.createElement("div");
    row.className = "catalogue-item";
    const text = document.createElement("strong");
    text.textContent = item.name || item.id;
    const remove = document.createElement("button");
    remove.type = "button";
    remove.className = "text-button";
    remove.textContent = "Remove";
    remove.setAttribute("aria-label", `Remove ${item.name || item.id}`);
    remove.addEventListener("click", () => {
      selected.delete(item.id);
      renderSelected();
      const checkbox = [...results.querySelectorAll("input")].find(
        (input) => input.value === item.id
      );
      if (checkbox) checkbox.checked = false;
    });
    row.append(text, remove);
    selectedList.append(row);
  });
}

async function loadCollections() {
  const version = ++requestVersion;
  prev.disabled = true;
  next.disabled = true;
  catalogueStatus.textContent = "Loading collections…";
  try {
    if (!(await checkSession())) return;
    const catalogueId = catalogueSelect.value;
    const filter = catalogueId
      ? {
          _or: [
            { partOfNetworks: { id: { equals: catalogueId } } },
            {
              partOfNetworks: {
                parentNetworks: { id: { equals: catalogueId } },
              },
            },
          ],
        }
      : {};
    const data = await graphql(
      config.graphqlUrl,
      `
        query Collections(
          $filter: CollectionsFilter
          $search: String
          $limit: Int
          $offset: Int
        ) {
          Collections(
            filter: $filter
            search: $search
            limit: $limit
            offset: $offset
            orderby: { name: ASC }
          ) {
            id
            name
            description
            pid
          }
          Collections_agg(filter: $filter, search: $search) {
            count
          }
        }
      `,
      {
        filter,
        search: searchInput.value.trim() || null,
        limit: pageSize,
        offset,
      }
    );
    if (version !== requestVersion || !signedIn) return;
    if (
      !Array.isArray(data.Collections) ||
      !Number.isInteger(data.Collections_agg?.count)
    )
      throw new Error("Collection results are incomplete.");
    count = data.Collections_agg.count;
    results.replaceChildren();
    data.Collections.forEach((item) => {
      const row = document.createElement("div");
      row.className = "catalogue-item";
      const checkbox = document.createElement("input");
      checkbox.type = "checkbox";
      checkbox.value = item.id;
      checkbox.checked = selected.has(item.id);
      checkbox.setAttribute("aria-label", `Select ${item.name || item.id}`);
      checkbox.addEventListener("change", () => {
        if (checkbox.checked) selected.set(item.id, item);
        else selected.delete(item.id);
        renderSelected();
      });
      const content = document.createElement("div");
      const name = document.createElement("strong");
      name.textContent = item.name || item.id;
      const description = document.createElement("p");
      description.textContent = item.description || "No description provided.";
      const link = document.createElement("a");
      link.href = collectionUrl(item.id);
      link.target = "_blank";
      link.rel = "noopener noreferrer";
      link.textContent = "Open collection in MOLGENIS catalogue ↗";
      content.append(name, description, link);
      row.append(checkbox, content);
      results.append(row);
    });
    catalogueStatus.textContent = count
      ? `${count} matching collection${count === 1 ? "" : "s"}.`
      : "No matching collections.";
    document.getElementById("catalogue-page").textContent = count
      ? `${offset + 1}–${Math.min(offset + pageSize, count)} of ${count}`
      : "";
    prev.disabled = offset === 0;
    next.disabled = offset + pageSize >= count;
  } catch (error) {
    if (version !== requestVersion) return;
    results.replaceChildren();
    document.getElementById("catalogue-page").textContent = "";
    catalogueStatus.textContent = `Could not load collections: ${error.message}`;
  }
}

document.getElementById("catalogue-refresh").addEventListener("click", () => {
  offset = 0;
  loadCollections();
});
catalogueSelect.addEventListener("change", () => {
  offset = 0;
  loadCollections();
});
searchInput.addEventListener("search", () => {
  offset = 0;
  loadCollections();
});
searchInput.addEventListener("keydown", (event) => {
  if (event.key === "Enter") {
    event.preventDefault();
    offset = 0;
    loadCollections();
  }
});
prev.addEventListener("click", () => {
  offset = Math.max(0, offset - pageSize);
  loadCollections();
});
next.addEventListener("click", () => {
  offset += pageSize;
  loadCollections();
});
document
  .querySelector('[data-view="reproduce"]')
  .addEventListener("click", () => {
    if (!results.childElementCount) loadCollections();
  });

planForm.addEventListener("submit", async (event) => {
  event.preventDefault();
  planStatus.textContent = "";
  if (!selected.size) {
    planStatus.textContent = "Select at least one collection.";
    return;
  }
  if (
    !document.getElementById("plan-title").value.trim() ||
    !document.getElementById("plan-steps").value.trim()
  ) {
    planStatus.textContent = "Provide a title and reproduction steps.";
    return;
  }
  try {
    if (!(await checkSession())) return;
    const plan = {
      format: "ELAN reproduction plan",
      version: 1,
      createdAt: new Date().toISOString(),
      catalogueSchema: config.schema,
      collections: [...selected.values()].map((item) => ({
        id: item.id,
        name: item.name,
        pid: item.pid || null,
        catalogueUrl: collectionUrl(item.id),
      })),
      title: document.getElementById("plan-title").value.trim(),
      dataVersion: document.getElementById("plan-version").value.trim(),
      steps: document.getElementById("plan-steps").value.trim(),
      environment: document.getElementById("plan-environment").value.trim(),
    };
    const url = URL.createObjectURL(
      new Blob([JSON.stringify(plan, null, 2)], { type: "application/json" })
    );
    const link = document.createElement("a");
    link.href = url;
    link.download = "elan-reproduction-plan.json";
    link.click();
    setTimeout(() => URL.revokeObjectURL(url), 1000);
    planStatus.textContent =
      "Plan downloaded locally; nothing was saved to MOLGENIS.";
  } catch (error) {
    planStatus.textContent = `Could not verify session: ${error.message}`;
  }
});

window.addEventListener("focus", async () => {
  if (!signedIn) return;
  try {
    const previousIdentity = sessionIdentity;
    if ((await checkSession()) && previousIdentity !== sessionIdentity) {
      setDashboardCollections([]);
      await Promise.all([loadCatalogues(), loadDashboardCollections()]);
    }
  } catch (error) {
    showSignedOut(`Unable to check MOLGENIS session: ${error.message}`);
  }
});

async function init() {
  try {
    config = dashboardConfig(window.location);
    renderSelected();
    await startSession();
  } catch (error) {
    authForm.hidden = true;
    authStatus.textContent = `Cannot start the app: ${error.message}.`;
  }
}
init();
