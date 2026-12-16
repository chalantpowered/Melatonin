const Test = require("node:test");
const Assert = require("node:assert/strict");
const Runtime = require("../Zero/Runtime.js");
const Config = require("../Zero/Config.js");

Test("the Mali-G52 draws at 0.7 and every other graphics chip at full size", function () {
  const Rules = Config.Game.Scales;
  Assert.equal(Runtime.Pick("ANGLE (ARM, Mali-G52, OpenGL ES 3.2)", Rules), 0.7);
  Assert.equal(Runtime.Pick("ANGLE (Intel, Mesa Intel(R) UHD Graphics 600)", Rules), 1);
  Assert.equal(Runtime.Pick("ANGLE (ARM, Mali-G57, OpenGL ES 3.2)", Rules), 1);
  Assert.equal(Runtime.Pick("", Rules), 1);
});

Test("the cover waits through the splash and opens when the credit screen fades in", async function () {
  const Rule = { Light: 32, Range: 30, Limit: 400 };
  const Eye = { Frames: 10, At: performance.now(), Light: 22, Range: 200 };
  const Keep = setInterval(function () { Eye.At = performance.now(); }, 20);
  const Early = Runtime.Credit(Eye, Rule);
  setTimeout(function () { Eye.Light = 18; Eye.Range = 1; }, 60);
  setTimeout(function () { Eye.Light = 40; Eye.Range = 3; }, 150);
  Assert.equal(await Early, "seen");
  Eye.Light = 20;
  Eye.Range = 150;
  Assert.equal(await Runtime.Credit(Eye, Rule), "late");
  clearInterval(Keep);
});

Test("a bright splash alone never counts as the credit screen", async function () {
  const Eye = { Frames: 10, At: performance.now(), Light: 120, Range: 200 };
  const Keep = setInterval(function () { Eye.At = performance.now(); }, 20);
  Assert.equal(await Runtime.Credit(Eye, { Light: 32, Range: 30, Limit: 200 }), "late");
  clearInterval(Keep);
});
