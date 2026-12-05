export const getApprovalStatus = (product) => {
  const raw = String(product?.approvalStatus || "").toLowerCase().trim();
  if (raw === "approved" || raw === "rejected" || raw === "pending") {
    return raw;
  }
  return product?.approved ? "approved" : "pending";
};

export const getApprovalStatusLabel = (product) => {
  const status = getApprovalStatus(product);
  if (status === "approved") return "Approved";
  if (status === "rejected") return "Rejected";
  return "Pending";
};

export const getDealOfDayLabel = (product) =>
  product?.dealOfDay ? "Active" : "Inactive";

export const matchesProductSearch = (
  product,
  searchInput,
  filterByApproved,
  filterByDealOfDay,
  filterByCategory = ""
) => {
  const normalizedSearch = (searchInput || "").toLowerCase();

  const productName = product?.productName ?? "";
  const productCategory = product?.productCategory ?? "";

  const productNameMatch = String(productName).toLowerCase().includes(normalizedSearch);
  const productCategoryMatch = String(productCategory)
    .toLowerCase()
    .includes(normalizedSearch);

  const status = getApprovalStatus(product);
  const approvedMatch =
    filterByApproved === "" ||
    (filterByApproved === "true" && status === "approved") ||
    (filterByApproved === "false" && status !== "approved") ||
    status === filterByApproved;

  const dealOfDayMatch =
    filterByDealOfDay === "" ||
    String(Boolean(product?.dealOfDay)) === filterByDealOfDay;

  const categoryMatch =
    !filterByCategory ||
    String(productCategory).trim().toLowerCase() === filterByCategory.trim().toLowerCase();

  return (
    (productNameMatch || productCategoryMatch) &&
    approvedMatch &&
    dealOfDayMatch &&
    categoryMatch
  );
};

const normalizeBulkHeaderKey = (key) =>
  String(key || "").trim().toLowerCase().replace(/[^a-z0-9]/g, "");

export const getBulkRowField = (row, aliases) => {
  if (!row || typeof row !== "object") return undefined;
  const normalizedMap = {};
  Object.entries(row).forEach(([k, v]) => {
    const nk = normalizeBulkHeaderKey(k);
    if (nk && !(nk in normalizedMap)) {
      normalizedMap[nk] = v;
    }
  });
  for (const alias of aliases) {
    const val = normalizedMap[normalizeBulkHeaderKey(alias)];
    if (val !== undefined && val !== null && String(val).trim() !== "") {
      return val;
    }
  }
  return undefined;
};

export const parseBulkImageRefs = (raw) => {
  if (Array.isArray(raw)) {
    return raw.map((item) => String(item || "").trim()).filter(Boolean);
  }
  if (typeof raw !== "string") return [];
  const trimmed = raw.trim();
  if (!trimmed) return [];

  if (trimmed.startsWith("[") && trimmed.endsWith("]")) {
    try {
      const parsed = JSON.parse(trimmed);
      if (Array.isArray(parsed)) {
        return parsed.map((item) => String(item || "").trim()).filter(Boolean);
      }
    } catch {
      // Fallback to delimiter split
    }
  }

  return trimmed
    .split(/(?:\r?\n|[;|]|,\s*(?=https?:\/\/|\/uploads\/|[^,\s/]+\.[a-z0-9]{2,5}(?:$|[,\s;|])))/i)
    .map((item) => item.trim())
    .filter(Boolean);
};

export const isValidBulkImageUrl = (value) => {
  if (typeof value !== "string") return false;
  const trimmed = value.trim();
  if (!trimmed) return false;
  if (trimmed.startsWith("/uploads/") && !trimmed.includes("..")) {
    return true;
  }
  try {
    const parsed = new URL(trimmed);
    return (
      (parsed.protocol === "http:" || parsed.protocol === "https:") &&
      Boolean(parsed.hostname) &&
      (parsed.hostname.includes(".") || parsed.hostname === "localhost")
    );
  } catch {
    return false;
  }
};

export const resolvePreviewRowImages = (row, uploadedImageLookup = null) => {
  const rawImage = getBulkRowField(row, [
    "imageURL",
    "imageURLs",
    "image",
    "images",
    "productImage",
    "productImages",
    "img",
    "imgUrl",
    "photo",
    "photos",
    "picture",
    "pictures",
    "imageFile",
    "imageFiles",
    "thumbnail",
  ]);
  const productId = String(
    getBulkRowField(row, ["productId", "sku", "id"]) || ""
  ).trim();

  const refs = parseBulkImageRefs(rawImage);
  const previewUrls = [];
  const invalidRefs = [];

  if (refs.length > 0) {
    for (const ref of refs) {
      if (isValidBulkImageUrl(ref)) {
        previewUrls.push(ref);
      } else if (uploadedImageLookup) {
        const cleanRef = ref.replace(/\\/g, "/");
        const fileName = cleanRef.split("/").pop()?.toLowerCase() || "";
        const dotIdx = fileName.lastIndexOf(".");
        const baseName = dotIdx > 0 ? fileName.slice(0, dotIdx) : fileName;
        const matched =
          uploadedImageLookup.byExactName?.get(fileName) ||
          uploadedImageLookup.byBaseName?.get(baseName);
        if (matched) {
          previewUrls.push(matched);
        } else {
          invalidRefs.push(ref);
        }
      } else {
        invalidRefs.push(ref);
      }
    }

    if (invalidRefs.length > 0) {
      return { status: "invalid", urls: [], invalidRefs };
    }
    return { status: "valid", urls: previewUrls, invalidRefs: [] };
  }

  if (productId && uploadedImageLookup?.byProductId) {
    const matched = uploadedImageLookup.byProductId.get(productId.toLowerCase());
    if (matched && matched.length > 0) {
      return { status: "valid", urls: matched, invalidRefs: [] };
    }
  }

  return { status: "missing", urls: [], invalidRefs: [] };
};
