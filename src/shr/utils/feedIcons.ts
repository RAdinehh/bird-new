export function getFeedSourceIcon(name: string, kind: "formula" | "item" = "item"): string {
  if (kind === "formula") return "feed";
  const n = (name || "").trim();
  if (/روغن/i.test(n)) return "oil";
  if (/سنگs*نمک/i.test(n)) return "rock_salt";
  if (/نمک/i.test(n)) return "salt";
  if (/بیs*کربناتs*کلسیم|بیکربناتs*کلسیم/i.test(n)) return "calcium_bicarbonate";
  if (/دی\s*کلسیم\s*فسفات|مونوکلسیم\s*فسفات|دی‌?کلسیم|فسفات|dcp|mcp/i.test(n)) return "phosphorus_calcium";
  if (/کربنات\s*کلسیم|کلسیم|آهک/i.test(n)) return "calcium_powder";
  if (/ذرت/i.test(n)) return "corn";
  if (/سویا|کنجاله سویا/i.test(n)) return "soybean_meal";
  if (/گندم/i.test(n)) return "wheat";
  if (/جو/i.test(n)) return "barley";
  if (/سبوس|wheat_bran|bran/i.test(n)) return "bran";
  if (/یونجه/i.test(n)) return "alfalfa";
  if (/کلزا|کانولا/i.test(n)) return "canola_meal";
  if (/آفتابگردان/i.test(n)) return "sunflower_meal";
  if (/کنجد/i.test(n)) return "sesame_meal";
  if (/ماهی|پودر ماهی/i.test(n)) return "fish_meal";
  if (/صدف/i.test(n)) return "oyster_shell";
  if (/مکمل|پرمیکس|ویتامین/i.test(n)) return "premix";
  if (/متیونین|لیزین|آمینو/i.test(n)) return "amino_acid";
  return "feed";
}
