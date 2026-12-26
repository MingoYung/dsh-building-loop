import assert from "node:assert/strict";
import test from "node:test";
import { apply } from "../governance/index.mjs";
import { setSessionProjectMode } from "../governance/session-mode.mjs";
import { fixture, host } from "./helpers.mjs";

// DSH captures the catalog before pre-step. A tool registered on the Agent
// itself survives restrict(), even if its name shadows a preset definition.
function mount(cwd, conversational = false) {
  const live = new Map(), inherited = new Map(), listeners = new Map();
  const local = new Map([["terminal", { name: "terminal" }]]);
  let root, guard;
  const tools = {
    register: tool => inherited.set(tool.name, tool),
    guard: fn => { guard = fn; },
    getAll: agent => root.getAll(agent),
    setRoot(registry) {
      root = registry;
      root.include({
        get: (name, agent) => local.get(name) ?? (agent?.hidden === name ? undefined : inherited.get(name)),
        getAll: agent => [
          ...[...inherited.values()].filter(t => t.name !== agent?.hidden && !local.has(t.name)),
          ...local.values(),
        ],
      });
    },
  };
  function agent(id, parentSession) {
    const actor = { id, session: { header: { cwd, parentSession } }, ctx: { tools: {
      ...tools, restrict: filter => { actor.filter = filter; },
    } } };
    live.set(id, actor);
    return actor;
  }
  apply({
    agents: { get: id => live.get(id) }, tools, subagents: {},
    ...(conversational ? { sessionQuery: { observeSession() {} } } : {}),
    logger: { warn() {} }, systemPrompt: { context() {} },
    on: (event, fn) => listeners.set(event, fn),
  });
  return { agent, local, root, names: actor => root.getAll(actor).map(tool => tool.name).sort(),
    deny: name => guard({ name }),
    step: actor => listeners.get("agent/pre-step")({ agent: actor }, async () => ({ kind: "enter", messages: [] })),
  };
}

test("new root sees the first prompt and the first step after a grant, without sharing roles", () => fixture(async cwd => {
  const h = mount(cwd, true);
  const a = h.agent("root"), b = h.agent("another");
  assert.deepEqual(h.names(a), ["building_loop_propose"]);
  assert.equal(a.filter, undefined);
  a.session.toolHistory = () => ({ tools: [{ name: "building_loop_propose", deferLoading: true }] });
  assert.equal((await h.step(a)).startsRequestSeries, true);
  assert.ok(!a.filter.allow.includes("terminal"));
  setSessionProjectMode(process.env.DSH_HOME, cwd, a.id, true);
  assert.deepEqual(h.names(a), ["building_loop", "building_loop_file", "building_loop_ledger"]);
  assert.deepEqual(h.names(b), ["building_loop_propose"]);
  a.session.toolHistory = () => ({ tools: [{ name: "building_loop", deferLoading: false }] });
  assert.equal((await h.step(a)).startsRequestSeries, undefined);
  setSessionProjectMode(process.env.DSH_HOME, cwd, a.id, false);
  assert.deepEqual(h.names(a), ["building_loop_propose"]);
  assert.deepEqual(h.names(h.agent("unknown-child", a.id)), []);
  h.agent(a.id);
  assert.deepEqual(h.names(a), []);
}));

test("new root respects host denials and rejects agent-local tools, including look-alike registrations", () => fixture(async cwd => {
  const h = mount(cwd);
  const owner = h.agent("root");
  assert.match(h.deny("terminal"), /禁止直接调用/);
  assert.equal(h.root.get("terminal", owner), undefined);
  assert.ok(h.root.get("building_loop_file", owner));
  owner.hidden = "building_loop_file";
  assert.equal(h.root.get("building_loop_file", owner), undefined);
  assert.ok(!h.names(owner).includes("building_loop_file"));
  h.local.set("building_loop", { name: "building_loop" });
  assert.ok(!h.names(owner).includes("building_loop"));
  assert.equal(h.root.get("building_loop", owner), undefined);
}));

test("new root reads the durable assignment before a resumed child's first step", () => fixture(async cwd => {
  const origin = host(cwd);
  const { childId } = await origin.flow("root", "advance");
  const h = mount(cwd);
  h.agent("root");
  const child = h.agent(childId, "root");
  assert.deepEqual(h.names(child), ["building_loop", "building_loop_file"]);
  assert.equal(h.root.get("building_loop_ledger", child), undefined);
  assert.equal(h.root.get("building_loop_quality", child), undefined);
}));
