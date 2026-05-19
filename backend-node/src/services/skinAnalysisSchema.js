const FALLBACK_ANALYSIS = {
  score: 75,
  skinAge: 28,
  skinType: "Combination",
  metrics: {
    acne: 85,
    wrinkles: 70,
    hydration: 60,
    texture: 80,
    pores: 65,
    spots: 75
  },
  conditions: [{ name: "General Assessment", severity: "Low", confidence: 70 }],
  recommendations: [
    "Use a gentle cleanser twice daily",
    "Apply sunscreen SPF 30+ every morning",
    "Consult a dermatologist for a detailed assessment"
  ]
};

function normalizeMetrics(metrics) {
  const defaults = FALLBACK_ANALYSIS.metrics;
  const source = metrics && typeof metrics === "object" ? metrics : {};
  const keys = ["acne", "wrinkles", "hydration", "texture", "pores", "spots"];
  const normalized = {};

  for (const key of keys) {
    const value = Number(source[key]);
    normalized[key] = Number.isFinite(value) ? Math.min(100, Math.max(0, Math.round(value))) : defaults[key];
  }

  return normalized;
}

export function normalizeAnalysis(raw) {
  const score = Number(raw?.score);
  const skinAge = Number(raw?.skinAge);
  const skinType = typeof raw?.skinType === "string" && raw.skinType.trim() ? raw.skinType.trim() : FALLBACK_ANALYSIS.skinType;

  return {
    score: Number.isFinite(score) ? Math.min(100, Math.max(0, Math.round(score))) : FALLBACK_ANALYSIS.score,
    skinAge: Number.isFinite(skinAge) ? Math.min(80, Math.max(12, Math.round(skinAge))) : FALLBACK_ANALYSIS.skinAge,
    skinType,
    metrics: normalizeMetrics(raw?.metrics),
    conditions: Array.isArray(raw?.conditions) && raw.conditions.length > 0 ? raw.conditions : FALLBACK_ANALYSIS.conditions,
    recommendations:
      Array.isArray(raw?.recommendations) && raw.recommendations.length > 0
        ? raw.recommendations
        : FALLBACK_ANALYSIS.recommendations
  };
}

export { FALLBACK_ANALYSIS };
