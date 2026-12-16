const Logs = (function () {
  const Lines = [];
  const Cap = 3000;
  let Panel = null;
  let Shown = false;
  let Taps = [];
  const Olds = {};
  let Hud = null;
  let Watching = false;
  let Source = null;
  let Stalls = [];
  let Gpu = "";

  const Clock = function () {
    return new Date().toISOString().slice(11, 23);
  };

  const Flatten = function (Items) {
    return Array.prototype.map
      .call(Items, function (Item) {
        if (typeof Item === "string") return Item;
        if (Item && Item.stack) return String(Item.stack);
        try {
          return JSON.stringify(Item);
        } catch (Failure) {
          return String(Item);
        }
      })
      .join(" ");
  };

  const Paint = function () {
    if (!Panel) return;
    const Stick = Panel.scrollTop + Panel.clientHeight >= Panel.scrollHeight - 24;
    Panel.textContent = Lines.join("\n");
    if (Stick) Panel.scrollTop = Panel.scrollHeight;
  };

  const Add = function (Kind, Text) {
    Lines.push(Clock() + " " + Kind + " " + Text);
    if (Lines.length > Cap) Lines.splice(0, Lines.length - Cap);
    if (Shown) Paint();
  };

  const Build = function () {
    Panel = document.createElement("pre");
    Panel.id = "Log";
    Panel.style.cssText =
      "position:fixed;inset:0;z-index:9;margin:0;padding:12px 12px 48px;box-sizing:border-box;overflow:auto;background:rgba(0,0,0,.94);color:#cfcfcf;font:11px/15px ui-monospace,Menlo,Consolas,monospace;white-space:pre-wrap;word-break:break-word;display:none";
    document.body.appendChild(Panel);
  };

  const Show = function (On) {
    if (!Panel) Build();
    Shown = Boolean(On);
    Panel.style.display = Shown ? "block" : "none";
    if (Shown) {
      Paint();
      Panel.scrollTop = Panel.scrollHeight;
    }
  };

  const Toggle = function () {
    Show(!Shown);
  };

  const Install = function (Corner) {
    ["log", "info", "warn", "error", "debug"].forEach(function (Name) {
      const Old = console[Name];
      Olds[Name] = Old;
      console[Name] = function () {
        Add(Name, Flatten(arguments));
        return Old.apply(console, arguments);
      };
    });
    window.addEventListener("error", function (Event) {
      Add("error", (Event.message || "error") + (Event.filename ? " @ " + Event.filename + ":" + Event.lineno : ""));
    });
    window.addEventListener("unhandledrejection", function (Event) {
      Add("reject", Flatten([Event.reason || ""]));
    });
    document.addEventListener("keydown", function (Event) {
      if (Event.code === "Backquote") {
        Event.preventDefault();
        Toggle();
      }
    });
    if (Corner) {
      Corner.addEventListener("pointerdown", function () {
        const Now = Date.now();
        Taps = Taps.filter(function (At) { return Now - At < 800; });
        Taps.push(Now);
        if (Taps.length >= 3) {
          Taps = [];
          Toggle();
        }
      });
    }
    const Hash = function () {
      if (/^#log/i.test(location.hash)) Show(true);
      if (/perf/i.test(location.hash)) Perf(true);
    };
    window.addEventListener("hashchange", Hash);
    Hash();
    Add("launcher", "build " + (typeof Config !== "undefined" ? Config.Launcher : "?") + " | " + navigator.userAgent + " | memory " + (navigator.deviceMemory || "?") + " GB | " + screen.width + "x" + screen.height + " @" + (window.devicePixelRatio || 1));
  };

  const Quiet = function () {
    if (/log|perf/i.test(location.hash)) return;
    ["log", "info", "debug"].forEach(function (Name) {
      if (Olds[Name]) console[Name] = Olds[Name];
    });
  };

  const Chip = function (Canvas) {
    try {
      const Gl = Canvas.getContext("webgl2") || Canvas.getContext("webgl");
      if (!Gl) return "no context";
      const Info = Gl.getExtension("WEBGL_debug_renderer_info");
      const Name = Info ? Gl.getParameter(Info.UNMASKED_RENDERER_WEBGL) : Gl.getParameter(Gl.RENDERER);
      const Packs = ["s3tc", "bptc", "astc", "etc"].filter(function (Kind) {
        return Gl.getSupportedExtensions().some(function (Item) { return Item.indexOf("compressed_texture_" + Kind) !== -1 || (Kind === "bptc" && Item.indexOf("texture_compression_bptc") !== -1); });
      });
      return Name + " | textures " + (Packs.join(", ") || "none compressed");
    } catch (Failure) {
      return "unknown";
    }
  };

  const Perf = function (On) {
    if (!On) {
      Watching = false;
      if (Hud) Hud.style.display = "none";
      return;
    }
    if (Watching) return;
    Watching = true;
    if (!Hud) {
      Hud = document.createElement("div");
      Hud.id = "Perf";
      Hud.style.cssText = "position:fixed;left:0;top:0;z-index:11;margin:0;padding:6px 8px;background:rgba(0,0,0,.72);color:#9fe39f;font:11px/14px ui-monospace,Menlo,Consolas,monospace;white-space:pre;pointer-events:none";
      document.body.appendChild(Hud);
    }
    Hud.style.display = "block";
    try {
      new PerformanceObserver(function (List) {
        const Now = performance.now();
        List.getEntries().forEach(function (Entry) { Stalls.push({ At: Now, Time: Entry.duration }); });
      }).observe({ type: "longtask", buffered: false });
    } catch (Failure) {}
    let Last = performance.now();
    let Frames = [];
    let Mark = Last;
    let Said = Last;
    const Tick = function (Now) {
      if (!Watching) return;
      Frames.push(Now - Last);
      Last = Now;
      if (Now - Mark >= 500) {
        const Span = Frames.reduce(function (A, B) { return A + B; }, 0);
        const Sorted = Frames.slice().sort(function (A, B) { return A - B; });
        const Slow = Sorted[Math.min(Sorted.length - 1, Math.floor(Sorted.length * 0.95))];
        Stalls = Stalls.filter(function (Item) { return Now - Item.At < 10000; });
        const Worst = Stalls.reduce(function (A, Item) { return Math.max(A, Item.Time); }, 0);
        const Canvas = document.getElementById("canvas");
        const Module = Source && Source.Module;
        const Wasm = Module && Module.HEAP8 ? Math.round(Module.HEAP8.length / 1048576) : 0;
        const Heap = performance.memory ? Math.round(performance.memory.usedJSHeapSize / 1048576) : 0;
        if (!Gpu && Canvas) Gpu = Chip(Canvas);
        const Text =
          Math.round((Frames.length * 1000) / Span) + " fps  frame p95 " + Slow.toFixed(1) + " ms  worst " + Sorted[Sorted.length - 1].toFixed(0) + " ms\n" +
          "stalls 10s: " + Stalls.length + "  longest " + Worst.toFixed(0) + " ms\n" +
          "canvas " + (Canvas ? Canvas.width + "x" + Canvas.height : "?") + "  scale " + (window.Scale || 1) + "  dpr " + (window.devicePixelRatio || 1) + "\n" +
          "game heap " + Wasm + " MB  js heap " + Heap + " MB\n" + Gpu;
        Hud.textContent = Text;
        if (Now - Said >= 10000) {
          Said = Now;
          Add("perf", Text.replace(/\n/g, " | "));
        }
        Frames = [];
        Mark = Now;
      }
      requestAnimationFrame(Tick);
    };
    requestAnimationFrame(Tick);
  };

  return { Quiet: Quiet, Perf: Perf, Attach: function (Instance) { Source = Instance; }, Install: Install, Add: Add, Show: Show, Toggle: Toggle, Text: function () { return Lines.join("\n"); } };
})();

if (typeof module !== "undefined") module.exports = Logs;
