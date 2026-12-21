export const normalizeProducts = (products) =>
  Array.isArray(products) ? products : [];

export const getProductDisplayName = (product) => {
  const rawName = product?.productName ?? "";
  return String(rawName).trim();
};

export const getProductImageUrls = (product) => {
  const imageURL = product?.imageURL;

  if (!Array.isArray(imageURL)) {
    return [];
  }

  return imageURL.filter(Boolean);
};

const normalizeText = (value) => String(value ?? "").trim().toLowerCase();

/**
 * Selects related products from the same category as the active product,
 * excluding the active product itself and ranking in-stock / matching-brand
 * or matching-type items first.
 */
export const getRelatedProducts = (allProducts, currentProduct, limit = 8) => {
  const products = normalizeProducts(allProducts);
  if (!currentProduct || limit <= 0) {
    return [];
  }

  const targetCategory = normalizeText(currentProduct.productCategory);
  if (!targetCategory) {
    return [];
  }

  const currentId = currentProduct._id ? String(currentProduct._id) : null;
  const currentCode = normalizeText(currentProduct.productId);
  const targetBrand = normalizeText(currentProduct.productBrand);
  const targetType = normalizeText(currentProduct.productType);

  const candidates = products.filter((item) => {
    if (!item) return false;
    if (currentId && item._id && String(item._id) === currentId) return false;
    if (!currentId && currentCode && normalizeText(item.productId) === currentCode) {
      return false;
    }
    return normalizeText(item.productCategory) === targetCategory;
  });

  const scoreItem = (item) => {
    let score = 0;
    if (Number(item.availableStockQuantity) > 0) score += 8;
    if (targetBrand && normalizeText(item.productBrand) === targetBrand) score += 4;
    if (targetType && normalizeText(item.productType) === targetType) score += 2;
    if (item.dealOfDay) score += 1;
    return score;
  };

  return candidates
    .map((item, idx) => ({ item, idx, score: scoreItem(item) }))
    .sort((a, b) => b.score - a.score || a.idx - b.idx)
    .slice(0, limit)
    .map((entry) => entry.item);
};
