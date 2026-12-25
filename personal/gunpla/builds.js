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
  {
    name: "Strike Freedom Gundam",
    grade: "mgex",
    series: "Mobile Suit Gundam SEED Destiny",
    photos: ["mgex/strike-freedom-01.jpg", "mgex/strike-freedom-02.jpg", "mgex/strike-freedom-03.jpg", "mgex/strike-freedom-04.jpg", "mgex/strike-freedom-05.jpg", "mgex/strike-freedom-06.jpg", "mgex/strike-freedom-07.jpg"],
  },
  {
    name: "Turn A Gundam",
    grade: "mg",
    series: "Turn A Gundam",
    photos: ["mg/turn-a-01.jpg", "mg/turn-a-02.jpg", "mg/turn-a-03.jpg", "mg/turn-a-04.jpg", "mg/turn-a-05.jpg"],
  },
  {
    name: "Zagan",
    grade: "hg",
    photos: ["hg/zagan-01.jpg", "hg/zagan-02.jpg", "hg/zagan-03.jpg", "hg/zagan-04.jpg", "hg/zagan-05.jpg", "hg/zagan-06.jpg", "hg/zagan-07.jpg", "hg/zagan-08.jpg"],
  },
  {
    name: "Sazabi Ver.Ka",
    grade: "mg",
    series: "Char's Counterattack",
    photos: ["mg/sazabi-verka-01.jpg", "mg/sazabi-verka-02.jpg", "mg/sazabi-verka-03.jpg", "mg/sazabi-verka-04.jpg", "mg/sazabi-verka-05.jpg", "mg/sazabi-verka-06.jpg", "mg/sazabi-verka-07.jpg", "mg/sazabi-verka-08.jpg", "mg/sazabi-verka-09.jpg", "mg/sazabi-verka-10.jpg", "mg/sazabi-verka-11.jpg"],
  },
  {
    name: "RX-78-02 Gundam (The Origin)",
    grade: "mg",
    series: "Mobile Suit Gundam: The Origin",
    photos: ["mg/rx-78-02-origin-01.jpg", "mg/rx-78-02-origin-02.jpg"],
  },
  {
    name: "Star Eternal",
    grade: "other",
    photos: ["other/star-eternal-01.jpg", "other/star-eternal-02.jpg", "other/star-eternal-03.jpg", "other/star-eternal-04.jpg", "other/star-eternal-05.jpg"],
  },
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
