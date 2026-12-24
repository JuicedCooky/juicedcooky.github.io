// Gunpla build log. This is the only file to edit when adding a build.
//
// To add a build:
//   1. Put its photos in personal/gunpla/photos/<grade>/, for example photos/hg/aerial-1.jpg.
//      Use JPG or WebP around 1600px on the long side so pages load quickly.
//   2. Add an entry to BUILDS below. The first photo is the cover.
//
// Fields:
//   name      kit name, as on the box                       (required)
//   grade     an id from GRADES: "hg", "rg", "mg", ...       (required)
//   photos    paths inside photos/, first one is the cover   (required, at least one)
//   series    the show or line it comes from                 (optional)
//   finished  when you finished it, "YYYY-MM"                (optional)
//   notes     a line or two: paint, panel lining, mods...    (optional)
//
// Example:
//   {
//     name: "RX-78-2 Gundam",
//     grade: "hg",
//     series: "Mobile Suit Gundam",
//     finished: "2026-11",
//     notes: "Straight build with panel lining and a matte top coat.",
//     photos: ["hg/rx-78-2-front.jpg", "hg/rx-78-2-back.jpg"],
//   },

export const BUILDS = [
];

// Grades in display order. "core" grades always get a section, even when empty;
// the rest only appear once they have a build.
export const GRADES = [
  { id: "eg", label: "EG", name: "Entry Grade", scale: "1/144" },
  { id: "hg", label: "HG", name: "High Grade", scale: "1/144", core: true },
  { id: "rg", label: "RG", name: "Real Grade", scale: "1/144", core: true },
  { id: "mg", label: "MG", name: "Master Grade", scale: "1/100", core: true },
  { id: "re100", label: "RE/100", name: "Reborn-One Hundred", scale: "1/100" },
  { id: "fm", label: "FM", name: "Full Mechanics", scale: "1/100" },
  { id: "mgex", label: "MGEX", name: "Master Grade Extreme", scale: "1/100" },
  { id: "pg", label: "PG", name: "Perfect Grade", scale: "1/60", core: true },
  { id: "sd", label: "SD", name: "Super Deformed", scale: "Non-scale" },
  { id: "other", label: "Other", name: "Other kits", scale: "Mixed" },
];
