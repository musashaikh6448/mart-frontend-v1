import {
  extractVariantAttributeGroups,
  findBestVariantForAttributeChange,
  formatVariantSummary,
  getCartItemKey,
  getCategoryVariantSchema,
  getDefaultVariant,
  getEnabledVariants,
  getVariantPricing,
  getVariantStock,
  isAttributeValueAvailable,
} from "./variantUtils";

describe("variantUtils", () => {
  const perfumeProduct = {
    _id: "perf-1",
    productCategory: "PERFUMES",
    offerPrice: 1699,
    mrp: 1699,
    availableStockQty: 46,
    variants: [
      { variantId: "VAR_2ML", label: "2ml", attributes: { size: "2ml" }, price: 99, mrp: 99, stock: 23, enabled: true },
      { variantId: "VAR_6ML", label: "6ml", attributes: { size: "6ml" }, price: 120, mrp: 120, stock: 7, enabled: true },
      { variantId: "VAR_50ML", label: "50ml", attributes: { size: "50ml" }, price: 999, mrp: 999, stock: 0, enabled: true },
      { variantId: "VAR_HIDDEN", label: "100ml", attributes: { size: "100ml" }, price: 1599, mrp: 1599, stock: 2, enabled: false },
    ],
  };

  it("filters enabled variants and selects the first in-stock default variant", () => {
    const enabled = getEnabledVariants(perfumeProduct);
    expect(enabled.map((v) => v.label)).toEqual(["2ml", "6ml", "50ml"]);
    expect(getDefaultVariant(perfumeProduct)?.variantId).toBe("VAR_2ML");
  });

  it("computes variant price, discount, and stock dynamically", () => {
    const sixMl = perfumeProduct.variants[1];
    expect(getVariantPricing(perfumeProduct, sixMl)).toEqual({
      offerPrice: 120,
      mrp: 120,
      discountPercent: 0,
      hasDiscount: false,
    });
    expect(getVariantStock(perfumeProduct, sixMl)).toBe(7);
    expect(getVariantStock(perfumeProduct, perfumeProduct.variants[2])).toBe(0);
  });

  it("distinguishes different variants of the same product in cart keys", () => {
    const key2ml = getCartItemKey({ _id: "perf-1", selectedVariant: perfumeProduct.variants[0] });
    const key6ml = getCartItemKey({ _id: "perf-1", selectedVariant: perfumeProduct.variants[1] });
    const keyPlain = getCartItemKey({ _id: "perf-1" });

    expect(key2ml).toBe("perf-1::VAR_2ML");
    expect(key6ml).toBe("perf-1::VAR_6ML");
    expect(key2ml).not.toBe(key6ml);
    expect(keyPlain).toBe("perf-1");
  });

  it("handles multi-attribute clothing variant switching cleanly", () => {
    const shirtVariants = [
      { variantId: "V1", label: "Black / M", attributes: { size: "M", color: "Black" }, price: 799, stock: 5, enabled: true },
      { variantId: "V2", label: "Black / L", attributes: { size: "L", color: "Black" }, price: 849, stock: 4, enabled: true },
      { variantId: "V3", label: "White / M", attributes: { size: "M", color: "White" }, price: 799, stock: 0, enabled: true },
      { variantId: "V4", label: "Blue / L", attributes: { size: "L", color: "Blue" }, price: 899, stock: 3, enabled: true },
    ];

    const groups = extractVariantAttributeGroups(shirtVariants);
    expect(groups).toEqual([
      { key: "size", values: ["M", "L"] },
      { key: "color", values: ["Black", "White", "Blue"] },
    ]);

    // Switching from Black / M to color=Blue falls back to L since Blue / M doesn't exist
    const picked = findBestVariantForAttributeChange(shirtVariants, shirtVariants[0], "color", "Blue");
    expect(picked.variantId).toBe("V4");

    // Check White availability when size=M is selected (exists, stock=0)
    const whiteForM = isAttributeValueAvailable(shirtVariants, shirtVariants[0], "color", "White");
    expect(whiteForM.existsForCombo).toBe(true);
    expect(whiteForM.inStock).toBe(false);
  });

  it("returns category-specific schemas without perfume fields leaking everywhere", () => {
    expect(getCategoryVariantSchema("PERFUMES").fields.map((f) => f.key)).toEqual(["size"]);
    expect(getCategoryVariantSchema("CLOTHES").fields.map((f) => f.key)).toEqual(["size", "color"]);
    expect(getCategoryVariantSchema("STATIONERY").fields.map((f) => f.key)).toEqual(["packSize", "color"]);
    expect(getCategoryVariantSchema("HOME & KITCHEN").fields.map((f) => f.key)).toEqual(["capacity", "material"]);
    expect(getCategoryVariantSchema("COSMETIC").fields.map((f) => f.key)).toEqual(["weight", "shade"]);
    expect(formatVariantSummary({ attributes: { capacity: "1L", material: "Steel" } })).toBe("1L · Steel");
  });
});
