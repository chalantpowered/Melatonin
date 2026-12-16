const Runtime = (function () {
  const Types = { Script: "text/javascript", Wasm: "application/wasm" };

  const Link = function (Part, Type) {
    return URL.createObjectURL(new Blob([Part], { type: Type }));
  };

  const Load = function (Url) {
    return new Promise(function (Resolve, Reject) {
      const Tag = document.createElement("script");
      Tag.src = Url;
      Tag.onload = function () { Resolve(); };
      Tag.onerror = function () { Reject(new Error("The game player script could not be loaded")); };
      document.head.appendChild(Tag);
    });
  };

  const Renderer = function () {
    try {
      const Canvas = document.createElement("canvas");
      const Gl = Canvas.getContext("webgl2") || Canvas.getContext("webgl");
      if (!Gl) return "";
      const Info = Gl.getExtension("WEBGL_debug_renderer_info");
      const Name = String(Info ? Gl.getParameter(Info.UNMASKED_RENDERER_WEBGL) : Gl.getParameter(Gl.RENDERER));
      const Lose = Gl.getExtension("WEBGL_lose_context");
      if (Lose) Lose.loseContext();
      return Name;
    } catch (Failure) {
      return "";
    }
  };

  const Pick = function (Name, Rules) {
    for (const Rule of Rules) if (Name.indexOf(Rule.Match) !== -1) return Rule.Scale;
    return 1;
  };

  const Watch = function (Canvas, Note) {
    const Tiny = document.createElement("canvas");
    Tiny.width = 8;
    Tiny.height = 5;
    const Pen = Tiny.getContext("2d", { willReadFrequently: true });
    const State = { Frames: 0, At: 0, R: 0, G: 0, B: 0, Range: 0, Light: 0, Off: false };
    let Last = 0;
    State.Hook = function () {
      if (State.Off) return;
      const Now = performance.now();
      if (Now - Last < 80) return;
      Last = Now;
      try {
        Pen.drawImage(Canvas, 0, 0, 8, 5);
        const Data = Pen.getImageData(0, 0, 8, 5).data;
        let R = 0, G = 0, B = 0, Low = 255, High = 0;
        for (let I = 0; I < Data.length; I += 4) {
          R += Data[I]; G += Data[I + 1]; B += Data[I + 2];
          const Lum = (Data[I] + Data[I + 1] + Data[I + 2]) / 3;
          if (Lum < Low) Low = Lum;
          if (Lum > High) High = Lum;
        }
        const N = Data.length / 4;
        State.R = Math.round(R / N); State.G = Math.round(G / N); State.B = Math.round(B / N);
        State.Range = Math.round(High - Low);
        State.Light = (State.R + State.G + State.B) / 3;
        State.At = Now;
        State.Frames++;
        if (Note) Note(State);
      } catch (Failure) {}
    };
    return State;
  };

  const Credit = function (Eye, Rule) {
    return new Promise(function (Resolve) {
      const Born = performance.now();
      const Poll = setInterval(function () {
        const Now = performance.now();
        const Fresh = Eye.Frames > 2 && Now - Eye.At < 600;
        const Seen = Fresh && Eye.Light >= Rule.Light && Eye.Range < Rule.Range;
        if (Seen || Now - Born > Rule.Limit) {
          clearInterval(Poll);
          Resolve(Seen ? "seen" : "late");
        }
      }, 40);
    });
  };

  const Boot = async function (Options) {
    const Release = Options.Release;
    const Settings = Options.Config;
    const Game = Settings.Game;
    const Report = Options.Report;
    const Phase = function (Name, Share) {
      const Span = Settings.Phases[Name];
      Report({ Phase: Name, Fraction: Span[0] + (Span[1] - Span[0]) * Math.min(1, Math.max(0, Share)) });
    };

    Phase("Start", 0);
    const Loader = Link(await Release.Open(Game.Loader), Types.Script);
    await Load(Loader);
    URL.revokeObjectURL(Loader);
    if (typeof createUnityInstance !== "function") throw new Error("The game player did not define createUnityInstance");
    Phase("Start", 0.25);

    const Framework = Link(await Release.Open(Game.Framework), Types.Script);
    Phase("Start", 0.4);
    const Code = URL.createObjectURL(await Release.Join(Game.Code, Types.Wasm));
    Phase("Start", 0.6);
    const Joined = await Release.Join(Game.Data);
    Phase("Start", 0.8);
    let Data = new Uint8Array(await Joined.arrayBuffer());
    Phase("Start", 1);
    console.log("game data " + Data.length + " bytes, code and framework verified");

    try {
      localStorage.removeItem("MelatoninScale");
    } catch (Failure) {}
    const Chip = Renderer();
    const Ratio = Pick(Chip, Settings.Game.Scales);
    console.log("graphics " + (Chip || "unknown") + ", render scale " + Ratio);
    const Setup = {
      devicePixelRatio: (window.devicePixelRatio || 1) * Ratio,
      dataUrl: "",
      frameworkUrl: Framework,
      codeUrl: Code,
      streamingAssetsUrl: "StreamingAssets",
      companyName: Game.Company,
      productName: Game.Name,
      productVersion: Game.Version,
      TOTAL_MEMORY: Game.Memory,
      preloadedData: Data,
      errorHandler: function (Message) {
        console.error("player: " + Message);
        return true;
      }
    };

    const Eye = Watch(Options.Canvas);
    Setup.postMainLoop = Eye.Hook;
    Phase("Load", 0);
    let Instance = null;
    try {
      Instance = await createUnityInstance(Options.Canvas, Setup, function (Share) {
        Phase("Load", Share);
      });
    } finally {
      Setup.preloadedData = null;
      Data = null;
      URL.revokeObjectURL(Framework);
      URL.revokeObjectURL(Code);
    }
    if (Instance && Instance.Module) Instance.Module.preloadedData = null;
    Phase("Load", 1);
    const How = await Credit(Eye, Game.Credit);
    Eye.Off = true;
    console.log("credit screen " + (How === "seen" ? "is fading in" : "not seen in time, opening anyway"));
    Options.Opened();
    return Instance;
  };

  return { Boot: Boot, Pick: Pick, Credit: Credit };
})();

if (typeof module !== "undefined") module.exports = Runtime;
