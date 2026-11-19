import { matchesProductSearch } from "./productListUtils";

describe("matchesProductSearch", () => {
  it("handles products with missing productName or productCategory without throwing", () => {
    const product = {
      productName: undefined,
      productCategory: null,
      approved: true,
      dealOfDay: false,
    };

    expect(() => matchesProductSearch(product, "tea", "", "")).not.toThrow();
    expect(matchesProductSearch(product, "tea", "", "")).toBe(false);
    expect(matchesProductSearch(product, "", "", "")).toBe(true);
  });

  it("matches a product when search text matches a valid field", () => {
    const product = {
      productName: "Green Tea",
      productCategory: undefined,
      approved: true,
      dealOfDay: false,
    };

    expect(matchesProductSearch(product, "green", "", "")).toBe(true);
  });

  it("filters products by category correctly", () => {
    const product1 = {
      productName: "Sony Headphones",
      productCategory: "Electronics",
      approved: true,
      dealOfDay: false,
    };
    const product2 = {
      productName: "Casual Shirt",
      productCategory: "CLOTHES",
      approved: true,
      dealOfDay: false,
    };

    expect(matchesProductSearch(product1, "", "", "", "Electronics")).toBe(true);
    expect(matchesProductSearch(product2, "", "", "", "Electronics")).toBe(false);
    expect(matchesProductSearch(product2, "", "", "", "CLOTHES")).toBe(true);
    expect(matchesProductSearch(product1, "", "", "", "")).toBe(true);
  });
});
