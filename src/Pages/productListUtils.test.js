import {
  getApprovalStatus,
  getApprovalStatusLabel,
  getDealOfDayLabel,
  isValidBulkImageUrl,
  matchesProductSearch,
  parseBulkImageRefs,
  resolvePreviewRowImages,
} from "./productListUtils";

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

  it("resolves pending, approved, and rejected statuses correctly", () => {
    const pendingProduct = { approved: false, dealOfDay: false };
    const approvedProduct = { approved: true, approvalStatus: "approved", dealOfDay: true };
    const rejectedProduct = { approved: false, approvalStatus: "rejected", dealOfDay: false };

    expect(getApprovalStatus(pendingProduct)).toBe("pending");
    expect(getApprovalStatusLabel(pendingProduct)).toBe("Pending");
    expect(getDealOfDayLabel(pendingProduct)).toBe("Inactive");

    expect(getApprovalStatus(approvedProduct)).toBe("approved");
    expect(getApprovalStatusLabel(approvedProduct)).toBe("Approved");
    expect(getDealOfDayLabel(approvedProduct)).toBe("Active");

    expect(getApprovalStatus(rejectedProduct)).toBe("rejected");
    expect(getApprovalStatusLabel(rejectedProduct)).toBe("Rejected");

    expect(matchesProductSearch(pendingProduct, "", "pending", "")).toBe(true);
    expect(matchesProductSearch(rejectedProduct, "", "pending", "")).toBe(false);
    expect(matchesProductSearch(rejectedProduct, "", "rejected", "")).toBe(true);
    expect(matchesProductSearch(rejectedProduct, "", "false", "")).toBe(true);
    expect(matchesProductSearch(approvedProduct, "", "true", "true")).toBe(true);
  });
});

describe("bulk upload image helpers", () => {
  it("validates http/https URLs and preserves commas inside CDN URLs", () => {
    const cdnUrl = "https://res.cloudinary.com/demo/image/upload/c_fill,w_500/perfume.jpg";
    expect(isValidBulkImageUrl(cdnUrl)).toBe(true);
    expect(parseBulkImageRefs(cdnUrl)).toEqual([cdnUrl]);
    expect(
      parseBulkImageRefs("https://example.com/1.jpg, https://example.com/2.jpg")
    ).toEqual(["https://example.com/1.jpg", "https://example.com/2.jpg"]);
    expect(isValidBulkImageUrl("not-a-url")).toBe(false);
    expect(isValidBulkImageUrl("C:\\images\\pic.jpg")).toBe(false);
  });

  it("maps rows to their own images and marks missing/invalid images cleanly", () => {
    const validRow = {
      productId: "TM_P1",
      productName: "Perfume One",
      imageURL: "https://example.com/p1.jpg",
    };
    const missingRow = {
      productId: "TM_P2",
      productName: "Perfume Two",
      imageURL: "",
    };
    const invalidRow = {
      productId: "TM_P3",
      productName: "Perfume Three",
      imageURL: "missing_local_file.jpg",
    };

    expect(resolvePreviewRowImages(validRow)).toEqual({
      status: "valid",
      urls: ["https://example.com/p1.jpg"],
      invalidRefs: [],
    });
    expect(resolvePreviewRowImages(missingRow)).toEqual({
      status: "missing",
      urls: [],
      invalidRefs: [],
    });
    expect(resolvePreviewRowImages(invalidRow)).toEqual({
      status: "invalid",
      urls: [],
      invalidRefs: ["missing_local_file.jpg"],
    });
  });
});
