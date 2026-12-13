import { describe, expect, it } from "vitest";
import classicJson from "../data/products/classic-cold-brew.json";
import hazelnutJson from "../data/products/hazelnut-cold-brew.json";
import {
  ProductValidationError,
  computeSavings,
  loadProductsFromModules,
  loadStoreCatalog,
  parseProductData,
} from "../utils/productCatalog";

describe("Store product JSON loading and validation", () => {
  it("loads both classic and hazelnut JSON files via the catalog loader", () => {
    const { products, errors } = loadStoreCatalog();

    expect(errors).toEqual([]);
    expect(products).toHaveLength(2);
    expect(products[0].id).toBe("classic-cold-brew");
    expect(products[1].id).toBe("hazelnut-cold-brew");

    const classic = products[0];
    expect(classic.name).toBe("Daily Brew Classic Cold Brew");
    expect(classic.packSize).toBe("200 ml × 6 pack");
    expect(classic.price).toBe(540);
    expect(classic.mrp).toBe(600);
    expect(classic.benefits).toHaveLength(3);
    expect(classic.faqs).toHaveLength(4);
    expect(classic.reviews.length).toBeGreaterThan(0);

    const hazelnut = products[1];
    expect(hazelnut.name).toBe("Daily Brew Hazelnut Cold Brew");
    expect(hazelnut.price).toBeNull();
    expect(hazelnut.mrp).toBeNull();
    expect(hazelnut.benefits).toHaveLength(3);
    expect(hazelnut.faqs).toHaveLength(4);
  });

  it("computes savings cleanly and handles null prices safely", () => {
    expect(computeSavings(540, 600)).toEqual({
      savingsAmount: 60,
      discountPercent: 10,
    });
    expect(computeSavings(null, null)).toBeNull();
    expect(computeSavings(500, 500)).toBeNull();
  });

  it("validates required product fields and rejects malformed JSON", () => {
    const valid = parseProductData(classicJson);
    expect(valid.id).toBe("classic-cold-brew");

    expect(() =>
      parseProductData({ ...classicJson, name: "   " }, "bad-name.json"),
    ).toThrow(ProductValidationError);

    expect(() =>
      parseProductData({ ...classicJson, price: 700, mrp: 600 }, "bad-mrp.json"),
    ).toThrow(/mrp.*cannot be less/i);

    expect(() =>
      parseProductData(
        { ...classicJson, benefits: classicJson.benefits.slice(0, 2) },
        "bad-benefits.json",
      ),
    ).toThrow(/at least 3/i);

    expect(() =>
      parseProductData(
        { ...classicJson, faqs: classicJson.faqs.slice(0, 3) },
        "bad-faqs.json",
      ),
    ).toThrow(/at least 4/i);
  });

  it("supports adding a third JSON product without duplicate IDs", () => {
    const thirdProduct = {
      ...hazelnutJson,
      id: "mocha-cold-brew",
      slug: "mocha-cold-brew",
      sortOrder: 3,
      name: "Daily Brew Mocha Cold Brew",
    };
    const result = loadProductsFromModules({
      "classic.json": classicJson,
      "hazelnut.json": hazelnutJson,
      "mocha.json": thirdProduct,
    });

    expect(result.errors).toEqual([]);
    expect(result.products).toHaveLength(3);
    expect(result.products[2].slug).toBe("mocha-cold-brew");

    const duplicateResult = loadProductsFromModules({
      "a.json": classicJson,
      "b.json": classicJson,
    });
    expect(duplicateResult.products).toHaveLength(1);
    expect(duplicateResult.errors[0]).toMatch(/duplicate product id/i);
  });
});
