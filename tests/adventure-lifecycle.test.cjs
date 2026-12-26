const test = require("node:test");
const assert = require("node:assert/strict");
const fs = require("node:fs");
const path = require("node:path");

const html = fs.readFileSync(path.resolve(__dirname, "..", "index.html"), "utf8");

test("adventure waits are cancelled and guarded by the turn token", ()=>{
  assert.match(html, /const pondWaits = new Map\(\)/);
  assert.match(html, /pondWaits\.clear\(\)/);
  assert.match(html, /async function waitVisible\(ms, tk=S\.turnToken\)/);
  assert.match(html, /if\(S\.turnToken !== tk\) return false/);
  assert.match(html, /await waitVisible\(700,tk\)/);
});

test("frog recount timers are tracked and invalidated on restart", ()=>{
  assert.match(html, /const recountTimers = new Set\(\)/);
  assert.match(html, /recountTimers\.forEach\(timer=>clearTimeout\(timer\)\)/);
  assert.match(html, /if\(S\.turnToken === tk && S\.phase==="frogs" && pondOn && !pondHidden\(\)\)/);
  assert.match(html, /recountFrogs\(S\.turnToken\)/);
});

test("live reduced-motion changes clear existing pond sparks", ()=>{
  assert.match(html, /const pondMotion = matchMedia\("\(prefers-reduced-motion: reduce\)"\)/);
  assert.match(html, /pondMotion\.addEventListener\("change"/);
  assert.match(html, /if\(!pondOn \|\| !REDUCE\(\)\) return/);
  assert.match(html, /sparks\.length = 0/);
});
