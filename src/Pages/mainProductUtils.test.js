import {
  formatCategoryTitle,
  getProductDisplayName,
  getProductImageUrls,
  getRelatedProducts,
  normalizeProducts,
} from "./mainProductUtils";

describe("mainProductUtils", () => {
  it("normalizes missing product arrays safely", () => {
    expect(normalizeProducts(undefined)).toEqual([]);
    expect(normalizeProducts(null)).toEqual([]);
    expect(normalizeProducts([{ productName: "Tea" }])).toEqual([{ productName: "Tea" }]);
  });

  it("returns a safe display name for missing product names", () => {
    expect(getProductDisplayName({})).toBe("");
    expect(getProductDisplayName({ productName: "Green Tea" })).toBe("Green Tea");
  });

  it("returns only valid image URLs from a possibly invalid image list", () => {
    expect(getProductImageUrls({ imageURL: undefined })).toEqual([]);
    expect(getProductImageUrls({ imageURL: ["a.jpg", null, "b.jpg"] })).toEqual([
      "a.jpg",
      "b.jpg",
    ]);
  });

  it("returns same-category related products excluding active product and prioritized by relevance", () => {
    const current = {
      _id: "1",
      productCategory: "PERFUMES",
      productBrand: "AFNAN",
      productType: "Perfume",
    };

    const catalog = [
      current,
      {
        _id: "2",
        productCategory: "SPORTS",
        productBrand: "AFNAN",
        availableStockQuantity: 10,
      },
      {
        _id: "3",
        productCategory: " perfumes ",
        productBrand: "LATTAFA",
        productType: "Perfume",
        availableStockQuantity: 5,
      },
      {
        _id: "4",
        productCategory: "PERFUMES",
        productBrand: "AFNAN",
        productType: "Perfume",
        availableStockQuantity: 0,
      },
      {
        _id: "5",
        productCategory: "PERFUMES",
        productBrand: "afnan",
        productType: "Perfume",
        availableStockQuantity: 12,
        dealOfDay: true,
      },
    ];

    const related = getRelatedProducts(catalog, current, 3);
    expect(related.map((p) => p._id)).toEqual(["5", "3", "4"]);
  });

  it("handles missing product or category safely in getRelatedProducts", () => {
    expect(getRelatedProducts([], null)).toEqual([]);
    expect(getRelatedProducts([{ _id: "2", productCategory: "BOOKS" }], {})).toEqual(
      []
    );
  });

  it("formats catalog category headings into clean Title Case", () => {
    expect(formatCategoryTitle("PERFUMES")).toBe("Perfumes");
    expect(formatCategoryTitle("HOME & KITCHEN")).toBe("Home & Kitchen");
    expect(formatCategoryTitle("TOY'S")).toBe("Toys");
    expect(formatCategoryTitle("DISPOSABLE ITEM'S")).toBe("Disposable Items");
    expect(formatCategoryTitle("GIFT-ITEMS")).toBe("Gift Items");
    expect(formatCategoryTitle("")).toBe("");
  });
});
