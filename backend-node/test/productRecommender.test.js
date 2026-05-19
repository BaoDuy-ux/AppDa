import test from "node:test";
import assert from "node:assert/strict";
import { getAllProducts, recommendForConditions } from "../src/services/productRecommender.js";

test("getAllProducts filters by category", () => {
  const serums = getAllProducts("Serum");
  assert.ok(serums.every((product) => product.category === "Serum"));
});

test("recommendForConditions matches acne products", () => {
  const products = recommendForConditions(["Acne"]);
  assert.ok(products.length > 0);
  const names = products.map((product) => product.name).join(" ");
  assert.match(names.toLowerCase(), /salicylic|niacinamide|cleanser/i);
});

test("recommendForConditions returns default slice when empty", () => {
  const products = recommendForConditions([]);
  assert.equal(products.length, 8);
});
