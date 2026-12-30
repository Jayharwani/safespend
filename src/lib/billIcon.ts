import type { IconName } from "./materialIcons";

const MATCHES: [RegExp, IconName][] = [
  [/phone|mobile|cell/, "call"],
  [/internet|wi-?fi|broadband/, "wifi"],
  [/water/, "water_drop"],
  [/electric|power|\bgas\b|energy|util/, "bolt"],
  [/health|medical|dental/, "health_and_safety"],
  [/\bcar\b|insurance|auto|vehicle|parking/, "directions_car"],
  [/\bbus\b|train|transit|metro|fare/, "directions_bus"],
  [/gym|fitness/, "fitness_center"],
  [/stream|\bsub|netflix|spotify|\btv\b|disney|hulu/, "live_tv"],
  [/rent|mortgage|home|housing/, "cottage"],
  [/school|tuition|college|student/, "school"],
  [/\bpet|\bvet\b/, "pets"],
  [/pharmac/, "local_pharmacy"],
  [/coffee|cafe/, "local_cafe"],
  [/food|grocer|dining|dinner|lunch|\beat/, "restaurant"],
  [/shop|store|amazon|clothes/, "shopping_bag"],
  [/card|loan|credit/, "credit_card"],
];

export function billIcon(name: string): IconName {
  const n = name.toLowerCase();
  return MATCHES.find(([re]) => re.test(n))?.[1] ?? "receipt_long";
}
