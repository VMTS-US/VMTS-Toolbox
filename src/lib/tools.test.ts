// Run with: npm test (Node's built-in test runner; no extra packages)
import { test } from "node:test";
import assert from "node:assert/strict";
import { canSeeTool, compareSections, getToolsForPerson, slugify, validateToolInput, type ToolRecord } from "./tools.ts";

const tool = (overrides: Partial<ToolRecord>): ToolRecord => ({
  id: overrides.slug ?? "id",
  slug: "slug",
  name: "Tool",
  description: "",
  url: "http://10.200.100.77:5184/",
  kind: "tool",
  section: "Everyone",
  icon: "wrench",
  status: "live",
  network_only: true,
  audience_departments: [],
  sort_order: 10,
  revision: 1,
  created_at: "",
  updated_at: "",
  ...overrides,
});

test("an empty audience means everyone, even people with no department", () => {
  assert.equal(canSeeTool(tool({}), { department: null }), true);
  assert.equal(canSeeTool(tool({}), null), true);
});

test("department matching ignores capitals and extra spaces", () => {
  const t = tool({ audience_departments: ["IT - Pricing Team"] });
  assert.equal(canSeeTool(t, { department: "it -  pricing team " }), true);
  assert.equal(canSeeTool(t, { department: "IT" }), false);
  assert.equal(canSeeTool(t, { department: null }), false);
});

test("dashboard: hides other departments' tools, retired tools, and puts Everyone first", () => {
  const tools = [
    tool({ slug: "acct", name: "Accounting Request", section: "Accounting", audience_departments: ["Accounting"] }),
    tool({ slug: "po", name: "PO Deletion", section: "Purchasing", audience_departments: ["Purchasing"] }),
    tool({ slug: "dir", name: "Directory", section: "Everyone" }),
    tool({ slug: "old", name: "Old", status: "retired" }),
  ];
  const seen = getToolsForPerson(tools, { department: "accounting" });
  assert.deepEqual(seen.map((t) => t.id), ["dir", "acct"]);
  assert.equal(seen[1].restrictedTo, undefined, "only admins get the audience label");
});

test("admins see every non-retired tool, labelled with its audience", () => {
  const tools = [tool({ slug: "po", audience_departments: ["Purchasing"] }), tool({ slug: "old", status: "retired" })];
  const seen = getToolsForPerson(tools, { department: "IT" }, { isAdmin: true });
  assert.deepEqual(seen.map((t) => t.id), ["po"]);
  assert.equal(seen[0].restrictedTo, "Purchasing");
});

test("coming-soon tools never send their address; unknown icons fall back", () => {
  const [seen] = getToolsForPerson([tool({ status: "coming_soon", icon: "nope" })], null);
  assert.equal(seen.url, null);
  assert.equal(seen.icon, "wrench");
});

test("sections: Everyone first, then A-Z", () => {
  assert.deepEqual(["IT", "Everyone", "Accounting"].sort(compareSections), ["Everyone", "Accounting", "IT"]);
});

const valid = {
  name: "  PO   Deletion ",
  description: "Remove purchase orders.",
  url: "http://10.200.100.77:5184/",
  kind: "tool",
  section: "Purchasing",
  icon: "file-x",
  status: "live",
  networkOnly: true,
  departments: ["Purchasing", "purchasing ", ""],
};

test("valid input is tidied: spaces collapsed, duplicate departments removed", () => {
  const { value, errors } = validateToolInput(valid);
  assert.deepEqual(errors, {});
  assert.equal(value?.name, "PO Deletion");
  assert.deepEqual(value?.departments, ["Purchasing"]);
});

test("rejects bad input with a message per field", () => {
  const { value, errors } = validateToolInput({ ...valid, name: " ", url: "javascript:alert(1)", icon: "x", kind: "app", status: "gone" });
  assert.equal(value, undefined);
  assert.ok(errors.name && errors.url && errors.icon && errors.kind && errors.status);
});

test("a live tool needs an address; coming soon does not", () => {
  assert.ok(validateToolInput({ ...valid, url: "" }).errors.url);
  assert.deepEqual(validateToolInput({ ...valid, url: "", status: "coming_soon" }).errors, {});
});

test("garbage input doesn't throw", () => {
  assert.ok(validateToolInput(null).errors.name);
  assert.ok(validateToolInput("x").errors.name);
});

test("slugify", () => {
  assert.equal(slugify("SAP Roles / TCode Lookup"), "sap-roles-tcode-lookup");
  assert.equal(slugify("!!!"), "tool");
});
