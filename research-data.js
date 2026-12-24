/* ------------------------------------------------------------------
   Thesis results for the Research section (research.js draws the chart).
   Numbers are from the thesis tables; methods are always listed in this order.

   Each metric:
     key       id for the tab
     tab       tab label
     title     chart heading
     unit      appended to each value
     better    "high", "low" or "zero" (closest to zero wins)
     max       end of the axis (the axis always starts at zero)
     values    one per method, in METHODS order
     ref       optional reference line { label, value }
     caption   one sentence under the chart: what the number means
     takeaway  one sentence: what it shows
------------------------------------------------------------------- */
export const METHODS = ["ZSCL", "ZSCL + OGD", "ZSCL + LoRA", "ZSCL + ShareLoRA", "ZSCL + SFAO"];

export const METRICS = [
  {
    key: "accuracy",
    tab: "Accuracy",
    title: "Average accuracy on all 11 datasets",
    unit: "%",
    better: "high",
    max: 100,
    values: [75.70, 74.72, 76.61, 75.46, 70.17],
    ref: { label: "Base CLIP", value: 65.86 },
    caption: "After training on all four tasks, scored on every dataset, seen or not. Higher is better.",
    takeaway: "Every method beats the untrained model. LoRA ends highest overall.",
  },
  {
    key: "forgetting",
    tab: "Forgetting",
    title: "Backward transfer (forgetting)",
    unit: "",
    better: "zero",
    max: 1.5,
    values: [-0.62, -0.53, -0.65, -1.26, -1.32],
    caption: "Average accuracy points lost on earlier tasks after learning later ones. Closer to zero is better.",
    takeaway: "OGD forgets the least. SFAO forgets the most across unrelated domains.",
  },
  {
    key: "transfer",
    tab: "Zero-shot",
    title: "Forward transfer (zero-shot)",
    unit: "",
    better: "zero",
    max: 15,
    values: [-1.48, -2.16, -2.76, -3.74, -14.42],
    caption: "Average change on a task before it is trained, from the step before. Closer to zero is better.",
    takeaway: "Plain ZSCL keeps the most zero-shot ability. SFAO's tight fit to one domain costs the next.",
  },
  {
    key: "params",
    tab: "Trainable weights",
    title: "Share of weights updated in training",
    unit: "%",
    better: "low",
    max: 100,
    values: [100, 100, 2.56, 0.81, 100],
    caption: "Out of CLIP's 151 M weights. Lower needs less GPU memory per update.",
    takeaway: "LoRA trains 3.9 M weights and ShareLoRA 1.2 M, yet both stay competitive.",
  },
];
