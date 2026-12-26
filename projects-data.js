/* ------------------------------------------------------------------
   Project data. PLACEHOLDER CONTENT: replace with the real details.

   Each project:
     id          short slug, shown in the breadcrumb as ID.SYS
     name        title
     stack       subtitle (platform // language)
     image       optional screenshot path, or a list of paths for a slideshow;
                 paths are relative to index.html, with forward slashes;
                 a placeholder shows if omitted
     links       buttons in the header; href "" shows the button disabled
     stats       cards; "meter" (0..1) adds a progress bar
     architecture, edgeCases, logs   content for the three tabs
------------------------------------------------------------------- */
export const PROJECTS = [
  {
    id: "gta_livability_index",
    name: "GTA Livability Index",
    stack: "Web // Python + JavaScript",
    image: ["project_assets/value_index/livability.png","project_assets/value_index/traffic.png"],
    links: [
      { label: "GitHub repo", href: "https://github.com/JuicedCooky/value_index" },
      { label: "Demo", href: "https://juicedcooky.github.io/value_index/" },
    ],
    stats: [
      { label: "Backend", value: "None, static site" },
      { label: "Data pipeline", value: "Python medallion (pandas, GeoPandas)" },
      { label: "511 scan", value: "360 events, 146 GTA (1 real run)" },
      { label: "ETL cadence", value: "15-min + weekly (GitHub Actions)" },
      { label: "Traffic tiles", value: "TomTom, free-tier, on-demand" },
    ],
    architecture: [
      "Weekly pipeline turns Census/OSM data into static files",
      "15-min GitHub Actions job polls Ontario 511 traffic API",
      "Browser loads static files, scores municipalities live",
      "TomTom tiles load on demand within the visible area",
      "Browser finds user's municipality via local geolocation",
    ],
    edgeCases: [
      { title: "Deploy race", text: "Diagnosed a GitHub Pages deploy race serving stale JS, fixed with commit-stamped asset versioning in CI." },
      { title: "Silent API failure", text: "Found an undocumented TomTom 401 that bypassed key-error handling, then added explicit handling for it." },
      { title: "Outlier-proof scoring", text: "Pydantic v2 build-failing checks and winsorized min-max scaling stop outliers from skewing rankings." },
      { title: "Privacy-preserving geolocation", text: "Found a user's municipality entirely client-side with a hand-written ray-casting point-in-polygon test." },
    ],
    logs: [
      ["fetch", "511 scan: 360 events, 146 in GTA"],
      ["build", "pipeline -> static topojson + parquet"],
      ["cache", "stale js cleared via asset versioning"],
      ["geo", "municipality resolved client-side"],
    ],
  },
  {
    id: "continual_learning_thesis",
    name: "Continual Learning Thesis",
    stack: "ML Research // Python",
    image: ["project_assets/thesis/tsne-2d.webm","project_assets/thesis/tsne-3d.webm"],
    links: [
      { label: "GitHub repo", href: "https://github.com/JuicedCooky/thesis" },
      { label: "Demo", href: "https://juicedcooky.github.io/thesis_ui_v2/" },
    ],
    stats: [
      { label: "Datasets", value: "10+ domains benchmarked" },
      { label: "Error reduction", value: "50% lower vs baseline", meter: 0.5 },
      { label: "Methods tested", value: "5+ methods (LoRA, OGD, Replay...)" },
      { label: "Training", value: "Distributed, Slurm + PyTorch" },
      { label: "Deployment", value: "Docker + AWS Lambda/ECR" },
    ],
    architecture: [
      "Domain datasets feed into benchmark evaluation pipeline",
      "Training distributes across HPC cluster via Slurm",
      "Trained models containerized for portable deployment",
      "Lambda serves containerized models via REST API",
      "Results flow into automated visualization dashboard",
    ],
    edgeCases: [
      { title: "Self-configuring GPU setup", text: "Entrypoint auto-detects GPU across native/WSL2/nvidia-smi hosts and installs the matching PyTorch build." },
      { title: "Cost-safety guardrails", text: "Built automated AWS Budgets and IAM policies to cap concurrency and guard against malicious traffic spikes." },
      { title: "Portable image distribution", text: "Published versioned Docker Hub images with a compose layer for single-command deployment anywhere." },
      { title: "Distributed training at scale", text: "Orchestrated distributed HPC training (Slurm + PyTorch Distributed) to speed convergence across 10+ datasets." },
    ],
    logs: [
      ["bench", "10+ domains, 50% lower error"],
      ["train", "distributed via Slurm + PyTorch"],
      ["deploy", "docker + aws lambda/ecr"],
      ["viz", "metrics -> dashboard pipeline"],
    ],
  },
  {
    id: "controller_tray",
    name: "Controller Tray",
    stack: "Windows Desktop // Rust",
    image: "project_assets/controller_tray/demo.webm",
    links: [
      { label: "GitHub repo", href: "https://github.com/JuicedCooky/controller-to-mouse" },
      { label: "Download", href: "https://github.com/JuicedCooky/controller-to-mouse/releases/latest" },
    ],
    stats: [
      { label: "Purpose", value: "Joystick -> mouse cursor" },
      { label: "Input APIs", value: "XInput + DirectInput 8" },
      { label: "Dual-stick modes", value: "4 (priority, largest, additive)" },
      { label: "UI", value: "Tray + egui settings, touch-sized" },
      { label: "Built for", value: "Lenovo Legion Go, detached controllers" },
    ],
    architecture: [
      "Tray icon opens an owner-drawn, DPI-scaled Win32 popup menu",
      "Background thread polls XInput or DirectInput every ~1 ms",
      "Deadzone, axis swap/invert and sensitivity shape each reading",
      "Frame-time-scaled deltas are sent to the cursor via SendInput",
      "Settings window saves config.toml; tray reloads it live",
    ],
    edgeCases: [
      { title: "Detached controllers", text: "Each detached Legion Go controller shows up as its own DirectInput device, so dual mode reads both and merges them into one cursor." },
      { title: "Raw DirectInput in Rust", text: "Rebuilt the c_dfDIJoystick data format by hand (axis GUIDs, offsets, 0-65535 ranges), since the windows crate doesn't ship it." },
      { title: "Hot-plug recovery", text: "Lost devices are re-acquired or re-enumerated automatically, and switching input type tears down and rebuilds the device state." },
      { title: "Touch-friendly tray", text: "Replaced the tiny native tray menu with an owner-drawn popup sized in 96-DPI units and scaled to the screen's real DPI." },
    ],
    logs: [
      ["poll", "xinput / directinput, ~1 ms loop"],
      ["merge", "dual sticks -> one cursor"],
      ["input", "SendInput relative mouse moves"],
      ["config", "config.toml reloaded live"],
    ],
  },
  {
    id: "kawartha_waterfront_cottage",
    name: "Kawartha Waterfront Cottage",
    stack: "Client Website // React + Vite",
    image: ["project_assets/kawartha/home.webp", "project_assets/kawartha/gallery.webp"],
    links: [
      { label: "GitHub repo", href: "https://github.com/JuicedCooky/fire_route" },
      { label: "Live site", href: "https://kawarthawaterfrontcottage.com/" },
    ],
    stats: [
      { label: "Status", value: "Live, custom domain" },
      { label: "Front end", value: "React/Vite SPA, 6 routes" },
      { label: "Media", value: "S3 + CloudFront, JSON manifests" },
      { label: "Video poster", value: "10 MB -> 491 KB" },
      { label: "Reviews", value: "Airbnb + VRBO, weekly scrape" },
    ],
    architecture: [
      "React/Vite SPA publishes to gh-pages under a custom domain",
      "JSON manifests map photo names to S3 via CloudFront",
      "Weekly GitHub Actions job scrapes Airbnb + VRBO reviews",
      "Merged reviews.json is pushed to main and gh-pages",
      "Lambda signs a JWT to query GA4 for the owner dashboard",
    ],
    edgeCases: [
      { title: "Bot detection", text: "Cleared Airbnb and VRBO bot checks by pairing direct BeautifulSoup parsing with Apify actors on residential proxies and async polling." },
      { title: "Credentials off the client", text: "A hand-rolled AWS Lambda signs a service-account JWT for GA4's Data API, so the Clerk-gated owner dashboard never holds keys." },
      { title: "Load time", text: "Per-route code splitting, self-hosted fonts and a compression pass that shrank a 10 MB video poster to 491 KB." },
      { title: "Media out of the repo", text: "Photos and video live in S3 behind CloudFront, resolved at runtime from manifests and an env-configurable base URL." },
    ],
    logs: [
      ["deploy", "vite build -> gh-pages, custom domain"],
      ["cdn", "54 photos via s3 + cloudfront"],
      ["cron", "weekly review scrape (airbnb, vrbo)"],
      ["ga4", "lambda-signed jwt -> owner dashboard"],
    ],
  },
  {
    id: "touch_player",
    name: "touch-player",
    stack: "Windows Desktop // Tauri 2 + Rust",
    image: "project_assets/touch_player/demo.webm",
    links: [
      { label: "GitHub repo", href: "https://github.com/JuicedCooky/touchscreen_player" },
      { label: "Download", href: "https://github.com/JuicedCooky/touchscreen_player/releases/latest" },
    ],
    stats: [
      { label: "Video engine", value: "libmpv, hardware-decoded" },
      { label: "UI", value: "Transparent WebView2 overlay" },
      { label: "Gestures", value: "Tap, double-tap zones, swipe" },
      { label: "Layout editor", value: "9 snap anchors, resize-safe" },
      { label: "Packaging", value: "NSIS + MSI installers" },
      { label: "Demo footage", value: "Sintel, © Blender Foundation, CC BY 3.0" },
    ],
    architecture: [
      "Tauri 2 window hosts libmpv rendering native video",
      "Transparent WebView2 draws the HTML/CSS controls on top",
      "Pointer Events turn touches into taps, zones and swipes",
      "UI talks to mpv through the tauri-plugin-libmpv API",
      "Installers bundle the native libmpv DLLs as resources",
    ],
    edgeCases: [
      { title: "Native plugin crash", text: "Traced an access-violation crash in a third-party Tauri/libmpv plugin to its node-format property conversion, and read mpv's track list as JSON text instead." },
      { title: "Touch vs. mouse intent", text: "Movement and timing thresholds with pointer capture separate taps, double-taps and swipes, with a full-screen editor for resizing the double-tap zones." },
      { title: "Layouts that survive resizing", text: "UI sections snap to 9 anchor points, avoid overlap, and keep their anchoring when the window resizes via a free-space-fraction position model." },
      { title: "Safe settings", text: "Draft/commit settings (Confirm/Cancel/Reset) with validated localStorage persistence and migration of older saved formats." },
    ],
    logs: [
      ["render", "libmpv -> native window, hw decode"],
      ["input", "tap / double-tap / swipe recognised"],
      ["layout", "sections snapped to 9 anchors"],
      ["build", "nsis + msi with libmpv dlls"],
    ],
  },
];

// Where the "See more" button at the end of the project list goes: the full archive page.
export const SEE_MORE_HREF = "projects/";
