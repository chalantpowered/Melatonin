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

  const Scale = function () {
    let Value = 1;
    try {
      const Asked = /[#&]scale=([0-9.]+|reset)/i.exec(location.hash);
      if (Asked) {
        if (Asked[1] === "reset") localStorage.removeItem("MelatoninScale");
        else localStorage.setItem("MelatoninScale", Asked[1]);
      }
      const Kept = parseFloat(localStorage.getItem("MelatoninScale"));
      if (Kept > 0) Value = Math.min(2, Math.max(0.25, Kept));
    } catch (Failure) {}
    return Value;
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

    const Ratio = Scale();
    window.Scale = Ratio;
    console.log("render scale " + Ratio + " of " + (window.devicePixelRatio || 1) + " device pixels");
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
    Logs.Attach(Instance);
    Phase("Load", 1);
    Options.Opened();
    return Instance;
  };

  return { Boot: Boot };
})();

if (typeof module !== "undefined") module.exports = Runtime;
