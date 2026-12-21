export const normalizeAttrKey = (key) => String(key ?? "").trim();
export const normalizeAttrValue = (value) => String(value ?? "").trim();

export const getEnabledVariants = (product) => {
  if (!product || !Array.isArray(product.variants)) return [];
  return product.variants.filter((variant) => variant && variant.enabled !== false);
};

export const getDefaultVariant = (product) => {
  const enabled = getEnabledVariants(product);
  if (enabled.length === 0) return null;
  const inStock = enabled.find((v) => Number(v.stock || 0) > 0);
  return inStock || enabled[0];
};

export const getVariantStock = (product, selectedVariant = null) => {
  if (selectedVariant) {
    return Math.max(0, Number(selectedVariant.stock || 0));
  }
  const raw = product?.availableStockQty;
  if (raw === null || raw === undefined) return 0;
  return Math.max(0, Number(raw) || 0);
};

export const getVariantPricing = (product, selectedVariant = null) => {
  const offerPrice = selectedVariant
    ? Number(selectedVariant.price ?? product?.offerPrice ?? 0)
    : Number(product?.offerPrice ?? 0);
  const mrpRaw = selectedVariant
    ? Number(selectedVariant.mrp ?? product?.mrp ?? offerPrice)
    : Number(product?.mrp ?? offerPrice);
  const mrp = mrpRaw >= offerPrice ? mrpRaw : offerPrice;
  const discountPercent =
    mrp > offerPrice && mrp > 0 ? Math.round(((mrp - offerPrice) / mrp) * 100) : 0;

  return {
    offerPrice,
    mrp,
    discountPercent,
    hasDiscount: mrp > offerPrice && mrp > 0,
  };
};

export const getCartItemKey = (item) => {
  if (!item) return "";
  const id = item._id ? String(item._id) : String(item.productId || "");
  const vId =
    item.selectedVariant?.variantId || item.variantId || "";
  return vId ? `${id}::${vId}` : id;
};

export const formatVariantSummary = (variantOrItem) => {
  if (!variantOrItem) return "";
  const directLabel = variantOrItem.variantLabel || variantOrItem.label;
  const attrs =
    variantOrItem.variantAttributes ||
    variantOrItem.selectedVariant?.attributes ||
    variantOrItem.attributes;

  if (attrs && typeof attrs === "object" && !Array.isArray(attrs)) {
    const parts = Object.entries(attrs)
      .map(([, val]) => String(val ?? "").trim())
      .filter(Boolean);
    if (parts.length > 0) {
      return parts.join(" · ");
    }
  }
  return String(directLabel || "").trim();
};

const ATTRIBUTE_LABELS = {
  size: "Select Size",
  shoeSize: "Select Shoe Size",
  color: "Select Colour",
  colour: "Select Colour",
  packSize: "Select Pack",
  pack: "Select Pack",
  capacity: "Select Capacity",
  material: "Select Material",
  ageGroup: "Select Age Group",
  model: "Select Model",
  weight: "Select Weight",
  shade: "Select Shade",
  option: "Select Option",
};

export const getAttributeDisplayLabel = (attrKey, category = "") => {
  const normCat = String(category || "").toUpperCase().trim();
  if (attrKey === "size" && normCat === "PERFUMES") {
    return "Select Bottle Size";
  }
  if (ATTRIBUTE_LABELS[attrKey]) {
    return ATTRIBUTE_LABELS[attrKey];
  }
  const spaced = attrKey
    .replace(/([A-Z])/g, " $1")
    .replace(/[_-]+/g, " ")
    .trim();
  return `Select ${spaced.charAt(0).toUpperCase()}${spaced.slice(1)}`;
};

/**
 * Extracts ordered unique attribute groups present on a list of variants.
 */
export const extractVariantAttributeGroups = (variants = []) => {
  if (!Array.isArray(variants) || variants.length === 0) return [];

  const keysOrder = [];
  const valueMap = new Map();

  variants.forEach((variant) => {
    const attrs = variant?.attributes;
    if (!attrs || typeof attrs !== "object") return;
    Object.entries(attrs).forEach(([k, v]) => {
      const key = normalizeAttrKey(k);
      const val = normalizeAttrValue(v);
      if (!key || !val) return;
      if (!valueMap.has(key)) {
        keysOrder.push(key);
        valueMap.set(key, new Set());
      }
      valueMap.get(key).add(val);
    });
  });

  return keysOrder.map((key) => ({
    key,
    values: Array.from(valueMap.get(key)),
  }));
};

/**
 * Finds the best variant when the user clicks one attribute option,
 * preserving other currently selected attributes wherever a matching variant exists.
 */
export const findBestVariantForAttributeChange = (
  variants = [],
  currentVariant = null,
  attrKey,
  attrValue
) => {
  const matchingByClickedAttr = variants.filter(
    (v) => normalizeAttrValue(v?.attributes?.[attrKey]) === normalizeAttrValue(attrValue)
  );
  if (matchingByClickedAttr.length === 0) return currentVariant;

  const currentAttrs = currentVariant?.attributes || {};
  const otherKeys = Object.keys(currentAttrs).filter((k) => k !== attrKey);

  // Rank candidates by how many other currently-selected attributes match + in-stock preference
  const ranked = matchingByClickedAttr.map((candidate, idx) => {
    let score = Number(candidate.stock || 0) > 0 ? 100 : 0;
    otherKeys.forEach((k) => {
      if (
        normalizeAttrValue(candidate?.attributes?.[k]) ===
        normalizeAttrValue(currentAttrs[k])
      ) {
        score += 10;
      }
    });
    return { candidate, idx, score };
  });

  ranked.sort((a, b) => b.score - a.score || a.idx - b.idx);
  return ranked[0].candidate;
};

/**
 * Checks whether a candidate option value for `attrKey` has at least one in-stock variant
 * matching the other selected attributes (or at all if no cross match exists).
 */
export const isAttributeValueAvailable = (
  variants = [],
  currentVariant = null,
  attrKey,
  attrValue
) => {
  const targetVal = normalizeAttrValue(attrValue);
  const currentAttrs = currentVariant?.attributes || {};
  const otherKeys = Object.keys(currentAttrs).filter((k) => k !== attrKey);

  const exactCombo = variants.filter(
    (v) =>
      normalizeAttrValue(v?.attributes?.[attrKey]) === targetVal &&
      otherKeys.every(
        (k) =>
          normalizeAttrValue(v?.attributes?.[k]) ===
          normalizeAttrValue(currentAttrs[k])
      )
  );

  if (exactCombo.length > 0) {
    return {
      existsForCombo: true,
      inStock: exactCombo.some((v) => Number(v.stock || 0) > 0),
      matchingVariant: exactCombo[0],
    };
  }

  const anyWithAttr = variants.filter(
    (v) => normalizeAttrValue(v?.attributes?.[attrKey]) === targetVal
  );

  return {
    existsForCombo: false,
    inStock: anyWithAttr.some((v) => Number(v.stock || 0) > 0),
    matchingVariant: anyWithAttr[0] || null,
  };
};

/**
 * Category-aware variant field definitions for Admin Product Add / Edit forms.
 */
export const getCategoryVariantSchema = (category = "") => {
  const cat = String(category || "").toUpperCase().trim();

  if (cat === "PERFUMES") {
    return {
      title: "Perfume Bottle Sizes & Decant Pricing (ml)",
      fields: [
        {
          key: "size",
          label: "Size (ml)",
          placeholder: "e.g. 2ml, 6ml, 8ml, 15ml, 30ml, 50ml",
          presets: ["2ml", "6ml", "8ml", "15ml", "30ml", "50ml", "100ml", "Sealed Bottle"],
        },
      ],
    };
  }

  if (cat === "CLOTHES" || cat === "CLOTHING" || cat === "FASHION") {
    return {
      title: "Clothing Size & Colour Variants",
      fields: [
        {
          key: "size",
          label: "Size",
          placeholder: "S, M, L, XL, XXL",
          presets: ["S", "M", "L", "XL", "XXL"],
        },
        {
          key: "color",
          label: "Colour",
          placeholder: "e.g. Black, White, Blue",
          presets: ["Black", "White", "Blue", "Red", "Green", "Grey"],
        },
      ],
    };
  }

  if (cat === "FOOTWEAR" || cat === "FOOTWERE" || cat === "SHOES") {
    return {
      title: "Footwear Size & Colour Variants",
      fields: [
        {
          key: "shoeSize",
          label: "Shoe Size",
          placeholder: "e.g. 6, 7, 8, 9, 10",
          presets: ["6", "7", "8", "9", "10", "11"],
        },
        {
          key: "color",
          label: "Colour",
          placeholder: "e.g. Black, White, Brown",
          presets: ["Black", "White", "Brown", "Blue"],
        },
      ],
    };
  }

  if (cat === "STATIONERY") {
    return {
      title: "Stationery Pack Size & Variant Options",
      fields: [
        {
          key: "packSize",
          label: "Pack Quantity",
          placeholder: "e.g. Pack of 1, Pack of 5, Pack of 10",
          presets: ["Pack of 1", "Pack of 5", "Pack of 10", "Pack of 20"],
        },
        {
          key: "color",
          label: "Colour / Ink (Optional)",
          placeholder: "e.g. Blue, Black, Assorted",
          presets: [],
        },
      ],
    };
  }

  if (cat === "HOME & KITCHEN" || cat === "CROCKERY" || cat === "HOME DECORE") {
    return {
      title: "Home & Kitchen Capacity & Material Variants",
      fields: [
        {
          key: "capacity",
          label: "Capacity / Size",
          placeholder: "e.g. 500ml, 1L, 2L",
          presets: ["500ml", "1L", "2L", "3L", "5L"],
        },
        {
          key: "material",
          label: "Material",
          placeholder: "e.g. Plastic, Steel, Glass",
          presets: ["Plastic", "Steel", "Glass", "Ceramic"],
        },
      ],
    };
  }

  if (cat === "TOY'S" || cat === "BABY & KIDS") {
    return {
      title: "Toys & Kids Age / Colour / Model Variants",
      fields: [
        {
          key: "ageGroup",
          label: "Age Group",
          placeholder: "e.g. 2-4 Years, 5-8 Years, 8+ Years",
          presets: ["0-2 Years", "2-4 Years", "5-8 Years", "8+ Years"],
        },
        {
          key: "color",
          label: "Colour",
          placeholder: "e.g. Red, Blue, Pink",
          presets: [],
        },
        {
          key: "model",
          label: "Model / Set",
          placeholder: "e.g. Standard Set, Deluxe Set",
          presets: [],
        },
      ],
    };
  }

  if (cat === "COSMETIC") {
    return {
      title: "Cosmetics Weight & Shade Variants",
      fields: [
        {
          key: "weight",
          label: "Weight / Volume",
          placeholder: "e.g. 30g, 50g, 100g",
          presets: ["30g", "50g", "100g", "200g", "50ml", "100ml"],
        },
        {
          key: "shade",
          label: "Shade / Variant",
          placeholder: "e.g. Natural, Matte, Rose",
          presets: [],
        },
      ],
    };
  }

  if (["ELECTRONICS", "MOBILES", "LAPTOPS", "WATCHES"].includes(cat)) {
    return {
      title: "Electronics Model / Capacity / Colour Variants",
      fields: [
        {
          key: "model",
          label: "Model / Edition",
          placeholder: "e.g. Standard, Pro, 128GB",
          presets: [],
        },
        {
          key: "capacity",
          label: "Capacity / Storage",
          placeholder: "e.g. 64GB, 128GB, 256GB",
          presets: [],
        },
        {
          key: "color",
          label: "Colour",
          placeholder: "e.g. Black, Silver, Blue",
          presets: [],
        },
      ],
    };
  }

  return {
    title: "Product-Specific Variants",
    fields: [
      {
        key: "option",
        label: "Variant / Model / Size",
        placeholder: "e.g. Pack of 1, Large, Standard",
        presets: [],
      },
      {
        key: "color",
        label: "Colour (Optional)",
        placeholder: "e.g. Black, Blue",
        presets: [],
      },
    ],
  };
};
