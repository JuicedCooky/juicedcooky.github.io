/* ------------------------------------------------------------------
   Project data. PLACEHOLDER CONTENT: replace with the real details.

   Each project:
     id          short slug, shown in the breadcrumb as ID.SYS
     name        title
     stack       subtitle (platform // language)
     image       optional path to a screenshot; a placeholder shows if omitted
     links       buttons in the header; href "" shows the button disabled
     stats       cards; "meter" (0..1) adds a progress bar
     architecture, edgeCases, logs   content for the three tabs
------------------------------------------------------------------- */
export const PROJECTS = [
  {
    id: "gunpla_tracker",
    name: "Gunpla Tracker",
    stack: "Native Android // Kotlin",
    image: "",
    links: [
      { label: "GitHub repo", href: "" },
      { label: "Design doc", href: "" },
      { label: "Demo", href: "" },
    ],
    stats: [
      { label: "Dataset", value: "2,317 model kits", meter: 0.7 },
      { label: "Test coverage", value: "47 JVM unit tests" },
      { label: "Pipeline", value: "4x parallel offscreen WebView workers" },
      { label: "Rate limiting", value: "Jittered backoff" },
      { label: "Translation", value: "On-device ML Kit + fuzzy bigram match" },
    ],
    architecture: [
      "Scheduler queues kits to look up",
      "Offscreen WebView workers fetch store pages in parallel",
      "Parser extracts prices and normalises currency",
      "Results cached locally and shown in the catalogue",
    ],
    edgeCases: [
      { title: "Cloudflare bypass", text: "TLS fingerprint mismatch, resolved via native UA and request pacing." },
      { title: "DOM extraction", text: "Structural link traversal instead of relying on obfuscated CSS classes." },
      { title: "Price parsing", text: "Multi-currency regex extraction with median-based outlier filtering." },
    ],
    logs: [
      ["boot", "scheduler online, 4 workers"],
      ["fetch", "batch 12/40 complete"],
      ["parse", "3 outliers dropped (median filter)"],
      ["cache", "2,317 kits indexed"],
    ],
  },
  {
    id: "price_compare",
    name: "Price Compare Extension",
    stack: "Browser extension // TypeScript",
    image: "",
    links: [
      { label: "GitHub repo", href: "" },
      { label: "Demo", href: "" },
    ],
    stats: [
      { label: "Status", value: "Placeholder", meter: 0.4 },
      { label: "Stores", value: "TBD" },
      { label: "Stack", value: "TBD" },
      { label: "Users", value: "TBD" },
    ],
    architecture: ["Placeholder step one", "Placeholder step two", "Placeholder step three"],
    edgeCases: [{ title: "Placeholder", text: "Describe an interesting problem this project solved." }],
    logs: [["info", "placeholder log line"]],
  },
  {
    id: "net_telemetry",
    name: "Network Telemetry Engine",
    stack: "Backend // TBD",
    image: "",
    links: [{ label: "GitHub repo", href: "" }],
    stats: [
      { label: "Status", value: "Placeholder", meter: 0.25 },
      { label: "Throughput", value: "TBD" },
      { label: "Stack", value: "TBD" },
      { label: "Latency", value: "TBD" },
    ],
    architecture: ["Placeholder step one", "Placeholder step two"],
    edgeCases: [{ title: "Placeholder", text: "Describe an interesting problem this project solved." }],
    logs: [["info", "placeholder log line"]],
  },
  {
    id: "mem_cache_bench",
    name: "Memory Cache Benchmark",
    stack: "Systems // TBD",
    image: "",
    links: [{ label: "GitHub repo", href: "" }],
    stats: [
      { label: "Status", value: "Placeholder", meter: 0.55 },
      { label: "Workloads", value: "TBD" },
      { label: "Stack", value: "TBD" },
      { label: "Result", value: "TBD" },
    ],
    architecture: ["Placeholder step one", "Placeholder step two"],
    edgeCases: [{ title: "Placeholder", text: "Describe an interesting problem this project solved." }],
    logs: [["info", "placeholder log line"]],
  },
];

// Where the "See more" button at the end of the project list goes.
// Swap for a full projects page once there is one.
export const SEE_MORE_HREF = "https://github.com/JuicedCooky?tab=repositories";
