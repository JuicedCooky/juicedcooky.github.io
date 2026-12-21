/* ------------------------------------------------------------------
   Every other project, for the full archive at /projects/.
   Generated from the Projects section of the resume (original/resume_og.tex);
   wording kept as written there. The two featured projects with full
   detail live in projects-data.js.

   Each project:
     name, tech, date   heading lines
     tags               filters it appears under: web, android, desktop, ml, games, systems
     links              optional buttons, e.g. { label: "GitHub repo", href: "..." }
     bullets            what was built
------------------------------------------------------------------- */
export const ARCHIVE = [
  {
    "name": "BLE Radar: Bluetooth Tracking & Localization App",
    "tech": "Kotlin, Android, Mapbox",
    "date": "Nov. 2026",
    "bullets": [
      "Built a native Android app in Kotlin that continuously scans Bluetooth Low Energy devices, estimates distance from RSSI using a log-distance path-loss model, and logs geotagged device activity to an on-device timeline visualized with the Mapbox Maps SDK.",
      "Implemented a weighted Levenberg-Marquardt trilateration solver from scratch to locate nearby BLE devices from distance-only readings taken as the user walks, with multi-start search, mirror-ambiguity detection, and error-radius estimates, verified with JUnit tests.",
      "Diagnosed a vendor-specific BLE throttling bug on a Samsung Galaxy S24+ by building custom scan diagnostics and reading adb dumpsys output, tracing a silent result drop-off to a 5-minute cutoff on unfiltered scans, then fixed it with scheduled scan restarts and screen-off filter sets, raising screen-off results from 2 to 301 in a 90-second test.",
      "Designed a reference-counted scanning engine shared by the UI and a foreground service, adapting BLE scan mode to app visibility and user battery preference, with permission-aware service types across Android 7 to 14+.",
      "Eliminated map freezes with thousands of stored points by moving rendering to GeoJSON style layers with zoom-scaled style expressions, off-main-thread feature building with coalesced jobs, and spatial grid merging.",
      "Implemented a Savitzky-Golay smoothing filter from scratch for unevenly spaced time-series data, with real-timestamp fitting, gap-aware runs, and an auto-scaling window, plus a pixel-column-decimated custom graph view for smooth scrubbing over large histories."
    ],
    "tags": [
      "android"
    ],
    "links": []
  },
  {
    "name": "touch-player",
    "tech": "Tauri 2, Rust, libmpv, JavaScript",
    "date": "Oct. 2026 - Nov. 2026",
    "bullets": [
      "Built a touch-first Windows video player using Tauri 2 and libmpv, rendering native hardware-decoded video under a transparent WebView2 UI with a full HTML/CSS control overlay.",
      "Diagnosed a native access-violation crash in a third-party Tauri/libmpv plugin by isolating it to its node-format property conversion, and resolved it by reading mpv's track list as JSON text instead.",
      "Implemented touch gesture recognition using the Pointer Events API (tap, double-tap zones, swipe) with movement/timing thresholds and pointer capture, plus a full-screen editor for resizing the double-tap zones.",
      "Designed a drag-and-drop layout editor where UI sections snap to 9 screen anchor points, avoid overlap, and retain their anchoring under window resizing via a free-space-fraction position model.",
      "Built a two-level sizing system (section stretch times per-button width/height factors) using CSS zoom and custom properties, with containment checks preventing buttons from overflowing their section.",
      "Implemented a draft/commit settings system (Confirm/Cancel/Reset) with validated localStorage persistence and migration of older saved formats, then packaged the app into NSIS and MSI installers bundling the native libmpv DLLs."
    ],
    "tags": [
      "desktop"
    ],
    "links": []
  },
  {
    "name": "Gunpla Tracker: Model Kit Catalogue & Price Tracker",
    "tech": "Kotlin, Android SDK, WebView, ML Kit",
    "date": "Oct. 2026",
    "bullets": [
      "Built a native Android app in Kotlin that scrapes and catalogues 2,300+ model kits from a Cloudflare-protected Japanese retailer, with grade/sub-line browsing, sort, search, and a lazily loaded, pinch-to-zoom photo gallery.",
      "Diagnosed blanket Cloudflare challenges as a User-Agent/TLS-fingerprint mismatch and resolved them by keeping the platform's default User-Agent and pacing requests, after confirming the retailer's English site serves no product data.",
      "Produced English names for every kit with on-device ML Kit translation, then replaced them with official names for about 57% of kits by extracting a catalogue embedded in a SvelteKit JS bundle and fuzzy-matching names with NFKC normalization, bigram similarity, and release-date disambiguation.",
      "Engineered a price-lookup pipeline driving offscreen WebViews with injected JavaScript to read Google results and user-chosen online stores, splitting results by DOM structure instead of obfuscated class names, and extracting product data via JSON-LD, Open Graph, and microdata fallbacks.",
      "Designed a visibility-driven search queue with up to 4 parallel page loaders, per-source rate limiting with jitter and CAPTCHA/challenge back-off, renderer-crash recovery, and resumable partial results that retry only the stores that were skipped.",
      "Kept parsing and matching logic in pure Kotlin, covered by 47 JVM unit tests, and documented architecture decisions and third-party site quirks in a maintained design document."
    ],
    "tags": [
      "android"
    ],
    "links": []
  },
  {
    "name": "Price Highlighter",
    "tech": "JavaScript, WebExtensions API",
    "date": "Oct. 2026",
    "bullets": [
      "Built a Firefox extension (Manifest V3, vanilla JavaScript) that detects prices in 40+ currencies on any web page, converts them using live exchange rates, and colour-codes each by its position in a user-defined price range.",
      "Engineered non-invasive price highlighting with the CSS Custom Highlight API and DOM Range objects instead of injected elements, keeping React-style sites fully functional, and bypassed strict page CSP by injecting runtime-generated styles through scripting.insertCSS.",
      "Designed a locale-agnostic price parser using a token-table regex with lookaround word boundaries and a heuristic to resolve ambiguous number formats such as 1,234.56 versus 1.234,56, plus domain-based resolution of ambiguous symbols like $, yen, and kr.",
      "Diagnosed a user-reported detection failure on a major retail site to an over-strict split-price matching rule, then replaced it with a character-to-text-node offset map to detect prices spanning multiple DOM nodes, verified with a jsdom test harness running the unmodified content script.",
      "Implemented incremental DOM rescanning with a batched MutationObserver and ancestor-based root merging, keeping dynamically loaded and in-place-updated prices highlighted without full-page rescans.",
      "Built a click-through Shadow DOM overlay rendering converted prices over the originals, repositioned per animation frame and hidden when the source price is clipped or covered."
    ],
    "tags": [
      "web"
    ],
    "links": []
  },
  {
    "name": "gesture_os",
    "tech": "Python, MediaPipe, OpenCV, Tkinter",
    "date": "Sept. 2026 - Nov. 2026",
    "bullets": [
      "Built a real-time gesture- and gaze-controlled desktop input system in Python, integrating two concurrent MediaPipe computer-vision pipelines (hand tracking, 478-point face/iris tracking) into a single low-latency capture loop with a custom Tkinter UI.",
      "Diagnosed a cursor-lag bug reported after minimizing the app window down to two independent Windows-level root causes (process power throttling and camera-driver frame throttling) using direct Win32 API calls and empirical backend verification, and shipped isolated fixes for both.",
      "Identified and fixed a hidden 10 FPS bottleneck in a real-time cursor-control loop caused by a third-party library's default rate limiting, restoring full camera-frame-rate responsiveness.",
      "Designed and implemented an on-screen calibration system that fits a per-user linear gaze-to-screen-pixel mapping from 5 sampled points, enabling accurate look-to-point cursor control without hardware eye-tracking equipment.",
      "Implemented click-by-wink detection using facial blendshape analysis, distinguishing intentional single-eye winks from ordinary blinks, with thresholds validated against real facial-expression data.",
      "Maintained 55 passing unit tests and zero lint errors across an actively evolving computer-vision application by architecting a strict separation between pure, camera-independent logic and stateful hardware-facing wrappers."
    ],
    "tags": [
      "desktop",
      "ml"
    ],
    "links": []
  },
  {
    "name": "Robots",
    "tech": "Unity, C#, NavMesh AI, UI Toolkit, Multi-Scene Architecture",
    "date": "June 2026 - Nov. 2026",
    "bullets": [
      "Built a procedural arena generator that constructs a fully playable arena at runtime from a grid of floor tiles, perimeter walls, and randomly-placed, density-controlled obstacles.",
      "Designed a wave-based enemy spawner with live difficulty scaling, incrementing enemy HP, damage, speed, and spawn rate on a configurable per-wave formula while clamping enemy speed to a fraction of the player's own to keep scaling from outpacing player mobility.",
      "Architected a multi-scene streaming system (Player, HUD, Map, and Menu scenes loaded and torn down independently) with a static C# event bus decoupling cross-scene communication, including late-subscribe state catch-up for HUDs loaded after gameplay already started.",
      "Implemented NavMesh-driven enemy AI with an Idle/Chase/Attack state machine and collider-radius-derived attack ranges that work correctly regardless of prefab scale, without per-enemy hand-tuning.",
      "Built a data-driven roguelite upgrade system (UI Toolkit) that rolls category-filtered upgrade cards on level-up and routes the chosen stat increase to player or weapon data automatically, so new weapon types integrate without changes to the upgrade-application code."
    ],
    "tags": [
      "games"
    ],
    "links": []
  },
  {
    "name": "Noti-Manager",
    "tech": "Android Studio, Google Console",
    "date": "June 2026",
    "bullets": [
      "Built a NotificationListenerService that intercepts system-wide Android notifications in real time, re-emitting them as grouped summary notifications using NotificationCompat.MessagingStyle and Android's notification grouping API.",
      "Designed an interactive canvas UI using Jetpack Compose where all installed apps are rendered as draggable circular bubbles, organized into user-defined groups with spring-physics animation (custom Verlet integrator with damping and collision separation).",
      "Implemented drag-and-drop group management allowing users to reassign apps across groups at runtime, with slot-swap reordering and automatic transfer detection based on proximity to group cluster radius.",
      "Persisted group configuration (membership, color, icon, position, grouping toggle) to SharedPreferences via JSON serialization, with lifecycle-aware save-on-pause triggered through a Compose DisposableEffect.",
      "Applied a circle-packing algorithm to compute optimal radial slot positions for arbitrarily sized groups, with pinch-to-zoom and pan navigation via Compose's transformable gesture API.",
      "Enforced Android's BIND_NOTIFICATION_LISTENER_SERVICE permission flow with a runtime access check on resume, conditionally rendering a setup screen or the main canvas depending on grant status.",
      "Fully published the app to the Google Play Store, distributing it to external developer testers via the internal testing track, then gathered and implemented structured user feedback to drive iterative bug fixes and UX refinements."
    ],
    "tags": [
      "android"
    ],
    "links": []
  },
  {
    "name": "Prompt Tuning Dual Translation Language Model",
    "tech": "Python, PyTorch, Transformers",
    "date": "Feb. 2026 - Apr. 2026",
    "bullets": [
      "Improved and deployed advanced Neural Translation Architectures leveraging the pretrained MarianMT foundation model.",
      "Deployed bi-directional translation models to generate high-quality synthetic data samples for low-resource languages.",
      "Fine-tuned synthetic generation workflows by deploying targeted prompt tuning with LLMs to significantly minimize hallucinations and cultural biases.",
      "Boosted baseline model performance metrics by 20%, validated using state-of-the-art metrics including BLEU, spBLEU, and chrF++."
    ],
    "tags": [
      "ml"
    ],
    "links": []
  },
  {
    "name": "Full Stack Multi-Function Tutor App",
    "tech": "TypeScript, Vite, Bulma, PostgreSQL",
    "date": "Mar. 2026 - Apr. 2026",
    "bullets": [
      "Designed and implemented a robust RESTful Backend API to seamlessly synchronize user states and active tutoring session configurations.",
      "Developed relational database schemas to efficiently store, query, and manage relational user and session analytics data.",
      "Designed an intuitive, responsive frontend navigation architecture alongside highly customizable layout dashboards for real-time sessions.",
      "Created native file-system integrations allowing users to safely archive and download session materials generated by the backend pipeline."
    ],
    "tags": [
      "web"
    ],
    "links": []
  },
  {
    "name": "Interactive 3D WebGL Portfolio",
    "tech": "JavaScript, Three.js, Cannon.js, Blender",
    "date": "May 2026",
    "bullets": [
      "Optimized asset delivery pipelines by modularizing complex 3D meshes in Blender, lowering polygon counts and runtime memory overhead via Three.js mesh instancing.",
      "Engineered a custom physics engine environment using Cannon.js to simulate spherical gravity vectors for a custom \"small-planet\" web navigation scheme.",
      "Implemented complex collision detection algorithms and rigid-body dynamics tailored for non-Euclidean environments to preserve stable object interactions.",
      "Designed a gamified UI experience by mapping career milestones to interactive 3D assets, drastically enhancing user retention and retention metrics."
    ],
    "tags": [
      "web",
      "games"
    ],
    "links": [
      {
        "label": "Live site",
        "href": "https://juicedcooky.github.io/3D-website"
      }
    ]
  },
  {
    "name": "PriceCompare: Firefox Price Comparison Extension",
    "tech": "JavaScript, WebExtensions API, Firefox AMO",
    "date": "June 2026",
    "bullets": [
      "Built a Firefox MV2 extension that scrapes product prices across user-configured stores using injected content scripts and Shopify JSON API detection, storing all results locally via browser.storage.local with no external data transmission.",
      "Engineered a multi-panel popup UI with persistent search history, starred saves, and tag-based filtering; submitted to Firefox AMO with a formal privacy policy."
    ],
    "tags": [
      "web"
    ],
    "links": []
  },
  {
    "name": "VR Dynamic Sandbox Simulation",
    "tech": "Unity, C#",
    "date": "Feb. 2026 - Apr. 2026",
    "bullets": [
      "Integrated rigid-body physics layers and custom collision mechanics to deliver a highly responsive, interactive VR sandbox environment.",
      "Built a dynamic joint and mechanical hinge infrastructure to fully support real-time, physics-calculated object construction workflows.",
      "Implemented foundational gameplay loop systems for resource gathering and inventory crafting using decoupled C# tool scripts.",
      "Created high-performance UI canvases to cleanly surface live telemetry concerning interactive tools, materials, and physics behaviors."
    ],
    "tags": [
      "games"
    ],
    "links": []
  },
  {
    "name": "Cloud-Based Multi-Threaded File Transfer System",
    "tech": "Rust, Tokio, TcpStream",
    "date": "Mar. 2025 - Apr. 2025",
    "bullets": [
      "Developed a high-throughput CLI application that securely mirrors files and hierarchical directory structures to target nodes using TCP Streams.",
      "Leveraged Tokio asynchronous multi-threading to mitigate single-channel TCP bottlenecks, accelerating data transfer benchmarks by over 40%.",
      "Integrated platform-native file dialog abstraction frameworks to offer a deeply intuitive, navigable UI user flow.",
      "Designed an optimized application-layer message framing protocol supporting parsing primitives for FILE, FOLDER, and PORT contexts."
    ],
    "tags": [
      "systems"
    ],
    "links": []
  },
  {
    "name": "Depth Estimation Neural Network",
    "tech": "Python, OpenCV, PyTorch, SciPy",
    "date": "Feb. 2025 - Apr. 2025",
    "bullets": [
      "Developed a convolutional neural network designed to estimate dense spatial depth contexts from isolated, monocular scene inputs.",
      "Trained models on raw outdoor imagery, engineering data manipulation and enhancement techniques to amplify feature edge gradients.",
      "Elevated training optimization stability and baseline convergence accuracies by experimenting with compounded loss configurations."
    ],
    "tags": [
      "ml"
    ],
    "links": []
  }
];

// Tags for the two featured projects in projects-data.js, by id.
export const FEATURED_TAGS = {
  gta_livability_index: ["web"],
  continual_learning_thesis: ["ml"],
};

export const FILTERS = [
  ["all", "All"],
  ["web", "Web"],
  ["android", "Android"],
  ["desktop", "Desktop"],
  ["ml", "ML / CV"],
  ["games", "Games"],
  ["systems", "Systems"],
];
