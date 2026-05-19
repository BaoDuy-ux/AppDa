import test from "node:test";
import assert from "node:assert/strict";
import { normalizeAnalysis } from "../src/services/skinAnalysisSchema.js";

test("normalizeAnalysis clamps score and fills metrics", () => {
  const result = normalizeAnalysis({
    score: 150,
    skinAge: 5,
    skinType: "Oily",
    metrics: { acne: 90, hydration: 40 },
    conditions: [{ name: "Acne", severity: "Low", confidence: 80 }],
    recommendations: ["Use sunscreen"]
  });

  assert.equal(result.score, 100);
  assert.equal(result.skinAge, 12);
  assert.equal(result.skinType, "Oily");
  assert.equal(result.metrics.acne, 90);
  assert.equal(result.metrics.hydration, 40);
  assert.equal(result.metrics.texture, 80);
  assert.equal(result.recommendations.length, 1);
});
