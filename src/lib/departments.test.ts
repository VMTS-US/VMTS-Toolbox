// Run with: npm test (Node's built-in test runner; no extra packages)
import { test } from "node:test";
import assert from "node:assert/strict";
import {
  audienceKeysFor,
  groupContains,
  renameInAudience,
  ungroupedDepartments,
  validateGroupInput,
} from "./departments.ts";
import { canSeeTool, getToolsForPerson, type ToolRecord } from "./tools.ts";

const group = (name: string, departments: string[], match_prefix: string | null = null) => ({ name, departments, match_prefix });

const STORES = group("Stores", ["Blue Diamond"], "TEC");
const IT = group("IT", ["IT", "IT USA"]);
const GROUPS = [STORES, IT, group("Sales", ["Sales Overhead", "East PHX 1"])];

test("listed departments match, ignoring capitals and extra spaces", () => {
  assert.equal(groupContains(IT, "IT USA"), true);
  assert.equal(groupContains(IT, "  it   usa "), true);
  assert.equal(groupContains(IT, "IT Pricing"), false);
  assert.equal(groupContains(IT, null), false);
});

test("the starting word matches whole words only", () => {
  assert.equal(groupContains(STORES, "TEC Mesa"), true);
  assert.equal(groupContains(STORES, "TEC North West Las Vegas"), true);
  assert.equal(groupContains(STORES, "tec  east mesa"), true);
  assert.equal(groupContains(STORES, "Blue Diamond"), true, "listed even without the TEC prefix");
  assert.equal(groupContains(STORES, "Technology"), false);
  assert.equal(groupContains(STORES, "Accounting US"), false);
});

test("a person counts as their department plus each of its groups", () => {
  assert.deepEqual([...audienceKeysFor("IT USA", GROUPS)], ["it usa", "it"]);
  assert.deepEqual([...audienceKeysFor("ACE OVH", GROUPS)], ["ace ovh"]);
  assert.deepEqual([...audienceKeysFor(null, GROUPS)], []);
});

test("a tool for a group reaches every department in it", () => {
  const forIt = { audience_departments: ["IT"] };
  assert.equal(canSeeTool(forIt, { department: "IT USA" }, GROUPS), true);
  assert.equal(canSeeTool(forIt, { department: "IT" }, GROUPS), true);
  assert.equal(canSeeTool(forIt, { department: "TEC Mesa" }, GROUPS), false);

  const forStores = { audience_departments: ["Stores"] };
  assert.equal(canSeeTool(forStores, { department: "TEC Tucson" }, GROUPS), true);
  assert.equal(canSeeTool(forStores, { department: "Blue Diamond" }, GROUPS), true);
  assert.equal(canSeeTool(forStores, { department: "Purchasing" }, GROUPS), false);
});

test("a tool for a single department still works without groups", () => {
  const forOne = { audience_departments: ["IT USA"] };
  assert.equal(canSeeTool(forOne, { department: "IT USA" }), true);
  assert.equal(canSeeTool(forOne, { department: "IT" }, GROUPS), false, "the group doesn't widen a single-department tool");
});

test("the dashboard filter uses the groups", () => {
  const base = { slug: "s", description: "", url: "http://x/", kind: "tool", icon: "wrench", status: "live", network_only: true, sort_order: 10, revision: 1, created_at: "", updated_at: "" } as const;
  const tools: ToolRecord[] = [
    { ...base, id: "a", name: "Store tool", section: "Stores", audience_departments: ["Stores"] },
    { ...base, id: "b", name: "IT tool", section: "IT", audience_departments: ["IT"] },
  ];
  assert.deepEqual(getToolsForPerson(tools, { department: "TEC Mesa" }, { groups: GROUPS }).map((t) => t.id), ["a"]);
  assert.deepEqual(getToolsForPerson(tools, { department: "TEC Mesa" }).map((t) => t.id), [], "no groups loaded: no match");
});

test("ungrouped departments are the ones no group takes in", () => {
  assert.deepEqual(ungroupedDepartments(["TEC Mesa", "IT USA", "ACE OVH", "IFILTER"], GROUPS), ["ACE OVH", "IFILTER"]);
});

test("renaming a group updates audiences without duplicates", () => {
  assert.deepEqual(renameInAudience(["it", "Stores"], "IT", "IT Team"), ["IT Team", "Stores"]);
  assert.deepEqual(renameInAudience(["IT", "IT Team"], "IT", "IT Team"), ["IT Team"]);
});

test("group input is tidied and checked", () => {
  const ok = validateGroupInput({ name: "  Stores ", departments: ["Blue Diamond", "blue  diamond", ""], matchPrefix: " TEC " });
  assert.deepEqual(ok.value, { name: "Stores", departments: ["Blue Diamond"], matchPrefix: "TEC" });

  assert.ok(validateGroupInput({ name: "", departments: ["IT"] }).errors.name);
  assert.ok(validateGroupInput({ name: "Empty", departments: [], matchPrefix: "" }).errors.departments);
});
