import React, { useMemo, useState } from "react";
import { getCategoryVariantSchema } from "./variantUtils";

const buildVariantIdFromLabel = (label, existingVariants = []) => {
  const slug = String(label || "VAR")
    .toUpperCase()
    .replace(/[^A-Z0-9]+/g, "_")
    .replace(/^_+|_+$/g, "");
  const base = slug ? `VAR_${slug}` : "VAR_OPTION";
  const existingIds = new Set(existingVariants.map((v) => v.variantId));
  if (!existingIds.has(base)) return base;
  let counter = 2;
  while (existingIds.has(`${base}_${counter}`)) {
    counter += 1;
  }
  return `${base}_${counter}`;
};

const VariantManager = ({
  category = "",
  variants = [],
  onChange,
  defaultPrice = "",
  defaultMrp = "",
}) => {
  const schema = useMemo(() => getCategoryVariantSchema(category), [category]);

  const [draftAttrs, setDraftAttrs] = useState({});
  const [draftLabel, setDraftLabel] = useState("");
  const [draftPrice, setDraftPrice] = useState("");
  const [draftMrp, setDraftMrp] = useState("");
  const [draftStock, setDraftStock] = useState("");
  const [customAttrKey, setCustomAttrKey] = useState("");
  const [customAttrVal, setCustomAttrVal] = useState("");
  const [draftError, setDraftError] = useState("");

  const safeVariants = Array.isArray(variants) ? variants : [];

  const handleDraftAttrChange = (key, value) => {
    setDraftError("");
    setDraftAttrs((prev) => ({
      ...prev,
      [key]: value,
    }));
  };

  const handleAddCustomAttrToDraft = () => {
    const cleanK = customAttrKey.trim();
    const cleanV = customAttrVal.trim();
    if (!cleanK || !cleanV) return;
    handleDraftAttrChange(cleanK, cleanV);
    setCustomAttrKey("");
    setCustomAttrVal("");
  };

  const computedPreviewLabel = useMemo(() => {
    if (draftLabel.trim()) return draftLabel.trim();
    const vals = Object.values(draftAttrs)
      .map((v) => String(v || "").trim())
      .filter(Boolean);
    return vals.join(" / ");
  }, [draftAttrs, draftLabel]);

  const handleAddVariant = () => {
    setDraftError("");
    const cleanedAttrs = {};
    Object.entries(draftAttrs).forEach(([k, v]) => {
      const ck = String(k || "").trim();
      const cv = String(v || "").trim();
      if (ck && cv) cleanedAttrs[ck] = cv;
    });

    const label = draftLabel.trim() || Object.values(cleanedAttrs).join(" / ");
    if (!label) {
      setDraftError("Please enter at least one variant attribute or label.");
      return;
    }

    const priceVal = Number(draftPrice !== "" ? draftPrice : defaultPrice);
    if (!Number.isFinite(priceVal) || priceVal < 0) {
      setDraftError("Please enter a valid selling price (₹).");
      return;
    }

    const mrpCandidate = Number(
      draftMrp !== "" ? draftMrp : defaultMrp !== "" ? defaultMrp : priceVal
    );
    const mrpVal =
      Number.isFinite(mrpCandidate) && mrpCandidate >= priceVal
        ? mrpCandidate
        : priceVal;

    const stockVal = Math.max(0, Math.floor(Number(draftStock || 0) || 0));

    const newVariant = {
      variantId: buildVariantIdFromLabel(label, safeVariants),
      label,
      attributes: cleanedAttrs,
      price: priceVal,
      mrp: mrpVal,
      stock: stockVal,
      enabled: true,
    };

    onChange([...safeVariants, newVariant]);
    setDraftAttrs({});
    setDraftLabel("");
    setDraftPrice("");
    setDraftMrp("");
    setDraftStock("");
  };

  const handleUpdateVariantField = (idx, field, value) => {
    const updated = safeVariants.map((variant, i) => {
      if (i !== idx) return variant;
      if (field === "price" || field === "mrp") {
        const num = Number(value);
        return {
          ...variant,
          [field]: Number.isFinite(num) && num >= 0 ? num : 0,
        };
      }
      if (field === "stock") {
        const num = Math.floor(Number(value));
        return {
          ...variant,
          stock: Number.isFinite(num) && num >= 0 ? num : 0,
        };
      }
      if (field === "enabled") {
        return { ...variant, enabled: Boolean(value) };
      }
      return { ...variant, [field]: value };
    });
    onChange(updated);
  };

  const handleDeleteVariant = (idx) => {
    const updated = safeVariants.filter((_, i) => i !== idx);
    onChange(updated);
  };

  return (
    <div
      className="card p-3 mt-2 mb-3"
      style={{ border: "1px solid #cbd5e1", borderRadius: "10px", background: "#f8fafc" }}
    >
      <div className="d-flex justify-content-between align-items-center mb-2">
        <strong style={{ color: "#004aad", fontSize: "15px" }}>
          {schema.title} ({safeVariants.length})
        </strong>
        <span className="text-muted small">
          {category ? `Category: ${category}` : "Select a category for tailored attributes"}
        </span>
      </div>

      {/* Variant Builder Controls */}
      <div className="row g-2 align-items-end mb-3">
        {schema.fields.map((field) => (
          <div className="col-12 col-md-4" key={field.key}>
            <label className="form-label mb-1 small fw-semibold">{field.label}</label>
            <input
              type="text"
              className="form-control form-control-sm"
              placeholder={field.placeholder}
              value={draftAttrs[field.key] || ""}
              onChange={(e) => handleDraftAttrChange(field.key, e.target.value)}
            />
            {field.presets && field.presets.length > 0 && (
              <div className="d-flex flex-wrap gap-1 mt-1">
                {field.presets.slice(0, 6).map((preset) => (
                  <button
                    key={preset}
                    type="button"
                    className={`btn btn-xs ${
                      draftAttrs[field.key] === preset
                        ? "btn-primary"
                        : "btn-outline-secondary"
                    }`}
                    style={{ fontSize: "11px", padding: "1px 6px" }}
                    onClick={() => handleDraftAttrChange(field.key, preset)}
                  >
                    {preset}
                  </button>
                ))}
              </div>
            )}
          </div>
        ))}

        <div className="col-6 col-md-3">
          <label className="form-label mb-1 small fw-semibold">Display Label</label>
          <input
            type="text"
            className="form-control form-control-sm"
            placeholder={computedPreviewLabel || "Auto or custom label"}
            value={draftLabel}
            onChange={(e) => setDraftLabel(e.target.value)}
          />
        </div>

        <div className="col-6 col-md-2">
          <label className="form-label mb-1 small fw-semibold">Price (₹)*</label>
          <input
            type="number"
            min="0"
            className="form-control form-control-sm"
            placeholder={defaultPrice ? String(defaultPrice) : "0"}
            value={draftPrice}
            onChange={(e) => setDraftPrice(e.target.value)}
          />
        </div>

        <div className="col-6 col-md-2">
          <label className="form-label mb-1 small fw-semibold">MRP (₹)</label>
          <input
            type="number"
            min="0"
            className="form-control form-control-sm"
            placeholder={defaultMrp ? String(defaultMrp) : "Same"}
            value={draftMrp}
            onChange={(e) => setDraftMrp(e.target.value)}
          />
        </div>

        <div className="col-6 col-md-2">
          <label className="form-label mb-1 small fw-semibold">Stock*</label>
          <input
            type="number"
            min="0"
            className="form-control form-control-sm"
            placeholder="Qty"
            value={draftStock}
            onChange={(e) => setDraftStock(e.target.value)}
          />
        </div>

        <div className="col-12 col-md-3 d-flex gap-2">
          <button
            type="button"
            className="btn btn-sm btn-primary w-100"
            onClick={handleAddVariant}
          >
            + Add Variant
          </button>
        </div>
      </div>

      {/* Optional custom attribute row */}
      <div className="row g-2 align-items-center mb-2">
        <div className="col-5 col-md-3">
          <input
            type="text"
            className="form-control form-control-sm"
            placeholder="Custom attr (e.g. edition)"
            value={customAttrKey}
            onChange={(e) => setCustomAttrKey(e.target.value)}
          />
        </div>
        <div className="col-5 col-md-3">
          <input
            type="text"
            className="form-control form-control-sm"
            placeholder="Value (e.g. Deluxe)"
            value={customAttrVal}
            onChange={(e) => setCustomAttrVal(e.target.value)}
          />
        </div>
        <div className="col-2 col-md-2">
          <button
            type="button"
            className="btn btn-sm btn-outline-primary w-100"
            onClick={handleAddCustomAttrToDraft}
          >
            Add Attr
          </button>
        </div>
      </div>

      {draftError && <div className="text-danger small mb-2">{draftError}</div>}

      {/* Configured Variants Table */}
      {safeVariants.length > 0 ? (
        <div className="table-responsive" style={{ maxHeight: "260px", overflowY: "auto" }}>
          <table className="table table-sm table-bordered bg-white align-middle mb-0" style={{ fontSize: "12px" }}>
            <thead className="table-light">
              <tr>
                <th>Label</th>
                <th>Attributes</th>
                <th style={{ width: "95px" }}>Price (₹)</th>
                <th style={{ width: "95px" }}>MRP (₹)</th>
                <th style={{ width: "85px" }}>Stock</th>
                <th style={{ width: "100px" }}>Status</th>
                <th style={{ width: "70px" }}>Action</th>
              </tr>
            </thead>
            <tbody>
              {safeVariants.map((variant, idx) => (
                <tr key={variant.variantId || idx}>
                  <td className="fw-semibold">{variant.label}</td>
                  <td>
                    {variant.attributes &&
                      Object.entries(variant.attributes).map(([k, v]) => (
                        <span
                          key={k}
                          className="badge bg-light text-dark border me-1"
                        >
                          {k}: {v}
                        </span>
                      ))}
                  </td>
                  <td>
                    <input
                      type="number"
                      min="0"
                      className="form-control form-control-sm"
                      value={variant.price ?? 0}
                      onChange={(e) =>
                        handleUpdateVariantField(idx, "price", e.target.value)
                      }
                    />
                  </td>
                  <td>
                    <input
                      type="number"
                      min="0"
                      className="form-control form-control-sm"
                      value={variant.mrp ?? variant.price ?? 0}
                      onChange={(e) =>
                        handleUpdateVariantField(idx, "mrp", e.target.value)
                      }
                    />
                  </td>
                  <td>
                    <input
                      type="number"
                      min="0"
                      className="form-control form-control-sm"
                      value={variant.stock ?? 0}
                      onChange={(e) =>
                        handleUpdateVariantField(idx, "stock", e.target.value)
                      }
                    />
                  </td>
                  <td>
                    <button
                      type="button"
                      className={`btn btn-sm w-100 ${
                        variant.enabled !== false
                          ? "btn-outline-success"
                          : "btn-outline-secondary"
                      }`}
                      style={{ fontSize: "11px" }}
                      onClick={() =>
                        handleUpdateVariantField(
                          idx,
                          "enabled",
                          variant.enabled === false
                        )
                      }
                    >
                      {variant.enabled !== false ? "Enabled" : "Disabled"}
                    </button>
                  </td>
                  <td>
                    <button
                      type="button"
                      className="btn btn-sm btn-outline-danger w-100"
                      style={{ fontSize: "11px" }}
                      onClick={() => handleDeleteVariant(idx)}
                    >
                      Delete
                    </button>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      ) : (
        <div className="text-muted small">
          No variants added yet. Add product-specific options above if this product comes in multiple sizes, colours, packs, weights, or capacities.
        </div>
      )}
    </div>
  );
};

export default VariantManager;
