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
];

// Where the "See more" button at the end of the project list goes.
// Swap for a full projects page once there is one.
export const SEE_MORE_HREF = "https://github.com/JuicedCooky?tab=repositories";
