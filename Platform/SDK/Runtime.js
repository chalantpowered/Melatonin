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
