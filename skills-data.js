/* ------------------------------------------------------------------
   Skill tree data, drawn by skills.js around the hub in the Skills section.

   Each branch:
     id      slug; also the CSS hook for its color (.branch-<id>)
     name    shown on the branch node and in the readout
     color   ring and line color
     angle   direction from the hub, in degrees (0 = right, 90 = down)
     skills  nodes on the first ring; "children" sit on the outer ring

   Each skill:
     name    full name, shown in the label and readout
     abbr    1-3 characters drawn inside the node
     note    optional line for the readout; leave it out if there's nothing true to say
------------------------------------------------------------------- */
export const BRANCHES = [
  {
    id: "cloud",
    name: "Cloud & Infra",
    color: "#8a6cf0",
    angle: -90,
    skills: [
      {
        name: "AWS", abbr: "AWS",
        note: "Media CDN and analytics backend for the Kawartha Waterfront Cottage site; thesis model API.",
        children: [
          { name: "Lambda", abbr: "λ", note: "Signs GA4 API calls for the cottage site's owner dashboard; serves containerized thesis models." },
          { name: "S3", abbr: "S3", note: "Stores the cottage site's photos and video." },
          { name: "CloudFront", abbr: "CF", note: "Serves the cottage site's photos and video." },
          { name: "ECR", abbr: "ECR", note: "Registry for the thesis model images." },
        ],
      },
      {
        name: "Docker", abbr: "Dk",
        note: "Versioned Docker Hub images with a compose layer for one-command deploys.",
      },
      {
        name: "GitHub Actions", abbr: "GA",
        note: "15-minute and weekly ETL jobs for the GTA Livability Index.",
      },
      {
        name: "PostgreSQL", abbr: "PG",
        children: [
          { name: "Redis", abbr: "Rd" },
        ],
      },
    ],
  },
  {
    id: "ml",
    name: "ML & Data",
    color: "#2fae74",
    angle: 0,
    skills: [
      {
        name: "Python", abbr: "Py",
        children: [
          { name: "NumPy", abbr: "Np" },
          { name: "Pandas", abbr: "Pd", note: "Medallion data pipeline for the GTA Livability Index." },
          { name: "FastAPI", abbr: "FA" },
        ],
      },
      {
        name: "PyTorch", abbr: "PT",
        note: "Continual learning thesis across 10+ domains.",
        children: [
          { name: "Slurm HPC", abbr: "HPC", note: "Distributed training on Alliance Canada HPC clusters." },
          { name: "Transformers", abbr: "Tf" },
        ],
      },
      {
        name: "TensorFlow", abbr: "TF",
        children: [
          { name: "Keras", abbr: "K" },
        ],
      },
      { name: "OpenCV", abbr: "CV" },
    ],
  },
  {
    id: "systems",
    name: "Systems",
    color: "#d9a21b",
    angle: 90,
    skills: [
      {
        name: "C / C++", abbr: "C++",
        note: "TA for weekly C++ labs on OOP, design patterns and data structures.",
        children: [
          { name: "OpenGL", abbr: "GL" },
          { name: "OpenMP", abbr: "MP" },
        ],
      },
      {
        name: "Rust", abbr: "Rs",
        children: [
          { name: "Tauri", abbr: "Ta" },
        ],
      },
      { name: "Java", abbr: "J" },
      { name: "Kotlin", abbr: "Kt" },
      { name: "Linux", abbr: "Lx" },
    ],
  },
  {
    id: "web",
    name: "Web",
    color: "#f07a2a",
    angle: 180,
    skills: [
      {
        name: "TypeScript", abbr: "TS",
        children: [
          { name: "React", abbr: "Re", note: "Front end of the Kawartha Waterfront Cottage site." },
          { name: "Vite", abbr: "Vi" },
          { name: "Vue", abbr: "Vu" },
        ],
      },
      {
        name: "JavaScript", abbr: "JS",
        children: [
          { name: "three.js", abbr: "3D" },
          { name: "Node.js", abbr: "Nd" },
        ],
      },
      {
        name: "HTML / CSS", abbr: "</>",
        children: [
          { name: "Tailwind", abbr: "Tw" },
        ],
      },
    ],
  },
];
