#!/usr/bin/env node
/**
 * MBTI 資料一致性檢查（掛在 prebuild，也可手動 `npm run check:data`）
 *
 * 規則（對每一型）：
 *   1. 「最合拍」與「需要練習」不可有重疊
 *   2. 兩個清單都不可包含自己
 *   3. 清單內的型別都必須是合法的 16 型之一，且不可重複
 * 有任何違規就 exit 1，擋住建置／部署。
 */
import { readFileSync } from "node:fs";

const src = readFileSync(new URL("../src/lib/mbti.ts", import.meta.url), "utf8");
const VALID = new Set(
  "INTJ INTP ENTJ ENTP INFJ INFP ENFJ ENFP ISTJ ISFJ ESTJ ESFJ ISTP ISFP ESTP ESFP".split(" "),
);

const list = (s) => [...s.matchAll(/"([A-Z]{4})"/g)].map((m) => m[1]);
const blocks = [...src.matchAll(/^ {4}type: "([A-Z]{4})"[\s\S]*?(?=^ {4}type: "|^};)/gm)];

const errors = [];
for (const [block, type] of blocks) {
  const best = block.match(/bestMatches:\s*\[([^\]]*)\]/);
  const grow = block.match(/growthPartners:\s*\[([^\]]*)\]/);
  if (!best || !grow) {
    errors.push(`${type}: 找不到 bestMatches 或 growthPartners`);
    continue;
  }
  const b = list(best[1]);
  const g = list(grow[1]);
  const both = b.filter((x) => g.includes(x));
  if (both.length) errors.push(`${type}: 最合拍與需要練習重疊 → ${both.join(", ")}`);
  for (const [name, arr] of [["最合拍", b], ["需要練習", g]]) {
    if (arr.includes(type)) errors.push(`${type}: ${name} 包含自己`);
    if (new Set(arr).size !== arr.length) errors.push(`${type}: ${name} 有重複`);
    for (const x of arr) if (!VALID.has(x)) errors.push(`${type}: ${name} 含不合法型別 ${x}`);
  }
}
if (blocks.length !== 16) errors.push(`只解析到 ${blocks.length} 型（應為 16）`);

if (errors.length) {
  console.error("✗ MBTI 資料檢查失敗：\n  " + errors.join("\n  "));
  process.exit(1);
}
console.log(`✓ MBTI 資料檢查通過（${blocks.length} 型，最合拍／需要練習無重疊）`);
