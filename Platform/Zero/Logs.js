const Logs = (function () {
  const Lines = [];
  const Cap = 3000;
  let Panel = null;
  let Shown = false;
  let Taps = [];
  const Olds = {};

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
    };
    window.addEventListener("hashchange", Hash);
    Hash();
    Add("launcher", "build " + (typeof Config !== "undefined" ? Config.Launcher : "?") + " | " + navigator.userAgent + " | memory " + (navigator.deviceMemory || "?") + " GB | " + screen.width + "x" + screen.height + " @" + (window.devicePixelRatio || 1));
  };

  const Quiet = function () {
    if (/^#log/i.test(location.hash)) return;
    ["log", "info", "debug"].forEach(function (Name) {
      if (Olds[Name]) console[Name] = Olds[Name];
    });
  };

  return { Quiet: Quiet, Install: Install, Add: Add, Show: Show, Toggle: Toggle, Text: function () { return Lines.join("\n"); } };
})();

if (typeof module !== "undefined") module.exports = Logs;
