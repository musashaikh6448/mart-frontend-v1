import React, { useState, useEffect, useContext } from "react";
import axios from "axios";
import { Link, useLocation, useParams, useNavigate } from "react-router-dom";
import {
  LuAlertCircle,
  LuCheckCircle2,
  LuChevronRight,
  LuMinus,
  LuPlus,
  LuRotateCcw,
  LuShare2,
  LuShieldCheck,
  LuShoppingCart,
  LuTruck,
  LuXCircle,
  LuZap,
} from "react-icons/lu";
import "../Assets/Styles/SingleProduct.css";
import { Context } from "../common/Context";
import Swal from "sweetalert2";
import { Base_Url, getAllProductAPI } from "../common/Apis";
import ProductCard from "../common/ProductCard";
import { formatCategoryTitle, getRelatedProducts } from "./mainProductUtils";
import {
  extractVariantAttributeGroups,
  findBestVariantForAttributeChange,
  formatVariantSummary,
  getAttributeDisplayLabel,
  getDefaultVariant,
  getEnabledVariants,
  getVariantPricing,
  getVariantStock,
  isAttributeValueAvailable,
  normalizeAttrValue,
} from "../common/variantUtils";
import emptyCartImg from "../Assets/Images/emptyCart.jpg";

const SingleProduct = () => {
  const { id } = useParams();
  const location = useLocation();
  const navigate = useNavigate();
  const [selectedImageIndex, setSelectedImageIndex] = useState(0);
  const [product, setProduct] = useState(null);
  const [selectedVariant, setSelectedVariant] = useState(null);
  const [relatedProducts, setRelatedProducts] = useState([]);

  const {
    handleAddToCart,
    ToastContainer,
    handleSingleProductQuantity,
    singleItems,
    handleSingleCheckout,
    setSingleItems,
    setSingleSavedAmount,
    setSingleSubTotal,
    setSingleDeliveryCharge,
    setSingleGrandTotal,
  } = useContext(Context);

  useEffect(() => {
    window.scrollTo(0, 0);
  }, [location.pathname, id]);

  useEffect(() => {
    setSelectedImageIndex(0);
    setSelectedVariant(null);
    setSingleItems((prev) => ({
      ...prev,
      quantity: 1,
      selectedVariant: null,
    }));
  }, [id, setSingleItems]);

  useEffect(() => {
    let isCancelled = false;
    setRelatedProducts([]);

    const fetchProduct = async () => {
      try {
        const response = await axios.get(
          `${Base_Url}/product/getoneproduct/${id}`
        );
        const fetchedProduct = response?.data?.getOneProduct;
        if (isCancelled) return;
        const initialVariant = getDefaultVariant(fetchedProduct);
        setProduct(fetchedProduct);
        setSelectedVariant(initialVariant);
        setSingleItems((prev) => ({
          ...prev,
          product: fetchedProduct,
          selectedVariant: initialVariant,
          quantity: 1,
        }));
      } catch (error) {
        console.error("Error fetching product:", error);
      }
    };

    fetchProduct();
    return () => {
      isCancelled = true;
    };
  }, [id, setSingleItems]);

  useEffect(() => {
    if (!product?._id || !product?.productCategory) {
      setRelatedProducts([]);
      return;
    }

    let isCancelled = false;

    const fetchRelatedProducts = async () => {
      try {
        const response = await axios.get(`${Base_Url}${getAllProductAPI}`);
        if (isCancelled) return;
        const related = getRelatedProducts(response?.data?.products, product, 8);
        setRelatedProducts(related);
      } catch (error) {
        console.error("Error fetching related products:", error);
        if (!isCancelled) {
          setRelatedProducts([]);
        }
      }
    };

    fetchRelatedProducts();
    return () => {
      isCancelled = true;
    };
  }, [product]);

  useEffect(() => {
    if (!product) return;
    const qty = singleItems?.quantity || 1;
    const { offerPrice: activePrice, mrp: activeMrp } = getVariantPricing(
      product,
      selectedVariant
    );
    const itemSubTotal = activePrice * qty;
    const itemSavedAmount = (activeMrp - activePrice) * qty;

    const deliveryCharge = itemSubTotal < 500 ? 30 : 0;
    const grandTotal = itemSubTotal + deliveryCharge;

    setSingleGrandTotal(grandTotal);
    setSingleDeliveryCharge(deliveryCharge);
    setSingleSubTotal(itemSubTotal);
    setSingleSavedAmount(itemSavedAmount > 0 ? itemSavedAmount : 0);
  }, [
    singleItems,
    product,
    selectedVariant,
    setSingleGrandTotal,
    setSingleDeliveryCharge,
    setSingleSubTotal,
    setSingleSavedAmount,
  ]);

  if (!product) {
    return (
      <div className="single-product-page-shell">
        <div className="single-product-page-wrapper">
          <div className="sp-loading-card">
            <div className="sp-loading-image" />
            <div className="sp-loading-lines">
              <div className="sp-loading-line short" />
              <div className="sp-loading-line" />
              <div className="sp-loading-line medium" />
              <div className="sp-loading-line" />
            </div>
          </div>
        </div>
      </div>
    );
  }

  const { productName, imageURL = [] } = product;
  const enabledVariants = getEnabledVariants(product);
  const hasVariants = enabledVariants.length > 0;
  const activePricing = getVariantPricing(product, selectedVariant);
  const activeStock = getVariantStock(product, selectedVariant);
  const isOutOfStock = activeStock < 1;
  const currentQuantity = singleItems?.quantity || 1;
  const computedTotalPrice = activePricing.offerPrice * currentQuantity;
  const attributeGroups = extractVariantAttributeGroups(enabledVariants);
  const isSingleDimensionVariants = attributeGroups.length <= 1;

  const handleVariantSelect = (variant) => {
    if (!variant) return;
    const vStock = Math.max(0, Number(variant.stock || 0));
    const currentQty = singleItems?.quantity || 1;
    const adjustedQty = vStock > 0 ? Math.min(currentQty, vStock) : 1;

    setSelectedVariant(variant);
    setSingleItems((prev) => ({
      ...prev,
      product,
      selectedVariant: variant,
      quantity: adjustedQty,
    }));
  };

  const handleAttributePick = (attrKey, attrVal) => {
    const nextVariant = findBestVariantForAttributeChange(
      enabledVariants,
      selectedVariant,
      attrKey,
      attrVal
    );
    if (nextVariant) {
      handleVariantSelect(nextVariant);
    }
  };

  const handleShare = async () => {
    if (navigator.share) {
      try {
        await navigator.share({
          title: product.productName,
          text: product.description,
          url: window.location.href,
        });
      } catch (error) {
        console.error("Error sharing:", error);
      }
    } else {
      try {
        await navigator.clipboard.writeText(window.location.href);
        Swal.fire({
          icon: "success",
          title: "Link Copied",
          text: "Product link copied to clipboard.",
          timer: 2000,
          showConfirmButton: false,
        });
      } catch (err) {
        console.error("Failed to copy link:", err);
      }
    }
  };

  const handleAddToCartClick = () => {
    if (isOutOfStock) {
      Swal.fire({
        icon: "error",
        title: "Out of Stock",
        text: selectedVariant
          ? `${product.productName} (${selectedVariant.label}) is currently out of stock.`
          : "This product is currently out of stock.",
      });
    } else {
      handleAddToCart(product, currentQuantity, selectedVariant);
    }
  };

  const handleCheckoutClick = () => {
    if (isOutOfStock) {
      Swal.fire({
        icon: "error",
        title: "Out of Stock",
        text: selectedVariant
          ? `${product.productName} (${selectedVariant.label}) is currently out of stock.`
          : "This product is currently out of stock.",
      });
    } else {
      setSingleItems((prev) => ({
        ...prev,
        product,
        selectedVariant,
        quantity: currentQuantity,
      }));
      const customerToken = localStorage.getItem("customerToken");
      if (!customerToken) {
        navigate(`/user-login?redirect=${encodeURIComponent("/sp-payment-step")}`);
      } else {
        handleSingleCheckout(product);
      }
    }
  };

  const specRows = [
    product.productCategory
      ? { label: "Category", value: formatCategoryTitle(product.productCategory) }
      : null,
    product.productType ? { label: "Type", value: product.productType } : null,
    selectedVariant?.attributes?.color || product.color
      ? { label: "Color", value: selectedVariant?.attributes?.color || product.color }
      : null,
    selectedVariant?.attributes?.size ||
    selectedVariant?.attributes?.shoeSize ||
    product.size
      ? {
          label: "Size",
          value:
            selectedVariant?.attributes?.size ||
            selectedVariant?.attributes?.shoeSize ||
            product.size,
        }
      : null,
    selectedVariant?.attributes?.material || product.material
      ? {
          label: "Material",
          value: selectedVariant?.attributes?.material || product.material,
        }
      : null,
    selectedVariant?.attributes?.capacity
      ? { label: "Capacity", value: selectedVariant.attributes.capacity }
      : null,
    selectedVariant?.attributes?.packSize
      ? { label: "Pack", value: selectedVariant.attributes.packSize }
      : null,
    selectedVariant?.attributes?.weight
      ? { label: "Weight", value: selectedVariant.attributes.weight }
      : null,
    Boolean(product.packetweight) && product.unitOfMeasure
      ? {
          label: "Weight / Size",
          value: `${product.packetweight} ${product.unitOfMeasure}`,
        }
      : null,
  ].filter(Boolean);

  return (
    <div className="single-product-page-shell">
      <div className="single-product-page-wrapper">
        <ToastContainer />

        {/* Breadcrumb */}
        <nav className="sp-breadcrumb" aria-label="Breadcrumb">
          <Link to="/" className="sp-breadcrumb-link">
            Home
          </Link>
          {product.productCategory && (
            <>
              <LuChevronRight className="sp-breadcrumb-sep" aria-hidden="true" />
              <Link
                to={`/category/${encodeURIComponent(product.productCategory)}`}
                className="sp-breadcrumb-link"
              >
                {formatCategoryTitle(product.productCategory)}
              </Link>
            </>
          )}
          <LuChevronRight className="sp-breadcrumb-sep" aria-hidden="true" />
          <span className="sp-breadcrumb-current" title={productName}>
            {productName}
          </span>
        </nav>

        <div className="single-product-container">
          {/* Left Column: Image Gallery */}
          <div className="product-gallery-section">
            <div className="main-image-display">
              <img
                src={imageURL?.[selectedImageIndex] || imageURL?.[0] || emptyCartImg}
                alt={productName}
                className="featured-product-image"
                onError={(e) => {
                  e.currentTarget.onerror = null;
                  e.currentTarget.src = emptyCartImg;
                }}
              />
              {product.dealOfDay && (
                <span className="product-badge deal-badge">Deal of the Day</span>
              )}
            </div>

            {imageURL?.length > 1 && (
              <div className="product-thumbnails-list">
                {imageURL.map((url, index) => (
                  <img
                    key={index}
                    src={url}
                    alt={`${productName} thumbnail ${index + 1}`}
                    className={`thumbnail-item ${
                      selectedImageIndex === index ? "active-thumbnail" : ""
                    }`}
                    onClick={() => setSelectedImageIndex(index)}
                  />
                ))}
              </div>
            )}

            <div className="sp-gallery-assurances">
              <div className="sp-assurance-chip">
                <LuShieldCheck className="sp-assurance-icon" aria-hidden="true" />
                <span>Verified Quality</span>
              </div>
              <Link to="/return-refund-policy" className="sp-assurance-chip sp-assurance-link">
                <LuRotateCcw className="sp-assurance-icon" aria-hidden="true" />
                <span>Return Policy</span>
              </Link>
            </div>
          </div>

          {/* Right Column: Product Info & Purchase Box */}
          <div className="product-info-section">
            <div className="product-header-row">
              {(product.productBrand || product.header) && (
                <span className="product-brand-tag">
                  {product.productBrand || product.header}
                </span>
              )}
              <button
                type="button"
                className="share-btn"
                onClick={handleShare}
                title="Share product"
              >
                <LuShare2 className="share-icon" aria-hidden="true" />
                <span>Share</span>
              </button>
            </div>

            <h1 className="single-product-title">{productName}</h1>

            {/* Pricing Section */}
            <div className="pricing-card">
              <div className="price-main-row">
                <span className="offer-price-tag" data-testid="single-product-price">
                  ₹{activePricing.offerPrice.toLocaleString("en-IN")}
                </span>
                {activePricing.hasDiscount && (
                  <span className="mrp-price-tag">
                    MRP: <del>₹{activePricing.mrp.toLocaleString("en-IN")}</del>
                  </span>
                )}
                {activePricing.hasDiscount && (
                  <span className="discount-badge">
                    {activePricing.discountPercent}% OFF
                  </span>
                )}
              </div>
              <p className="tax-inclusive-note">
                Inclusive of all taxes
                {selectedVariant && (
                  <span className="selected-variant-price-note">
                    {" "}
                    · Selected: <strong>{formatVariantSummary(selectedVariant)}</strong>
                  </span>
                )}
              </p>
            </div>

            {/* Dynamic Variant Selection */}
            {hasVariants && (
              <div className="variant-selection-box" data-testid="variant-selector">
                {isSingleDimensionVariants ? (
                  <div className="variant-group">
                    <div className="variant-group-header">
                      <span className="variant-group-label">
                        {attributeGroups.length === 1
                          ? getAttributeDisplayLabel(
                              attributeGroups[0].key,
                              product.productCategory
                            )
                          : "Select Variant"}
                        :
                      </span>
                      {selectedVariant && (
                        <span className="variant-selected-badge">
                          {selectedVariant.label}
                        </span>
                      )}
                    </div>
                    <div className="variant-cards-grid">
                      {enabledVariants.map((variant) => {
                        const vStock = Math.max(0, Number(variant.stock || 0));
                        const vOutOfStock = vStock < 1;
                        const isSelected =
                          selectedVariant?.variantId === variant.variantId;
                        return (
                          <button
                            key={variant.variantId}
                            type="button"
                            disabled={vOutOfStock}
                            onClick={() => handleVariantSelect(variant)}
                            className={`variant-option-card ${
                              isSelected ? "selected" : ""
                            } ${vOutOfStock ? "out-of-stock" : ""}`}
                          >
                            <span className="variant-card-label">{variant.label}</span>
                            <span className="variant-card-price">
                              ₹{Number(variant.price || 0).toLocaleString("en-IN")}
                            </span>
                            {vOutOfStock ? (
                              <span className="variant-card-stock oos">
                                Out of Stock
                              </span>
                            ) : vStock <= 5 ? (
                              <span className="variant-card-stock low">
                                {vStock} left
                              </span>
                            ) : null}
                          </button>
                        );
                      })}
                    </div>
                  </div>
                ) : (
                  <div className="variant-multi-groups">
                    {attributeGroups.map((group) => {
                      const selectedAttrVal = normalizeAttrValue(
                        selectedVariant?.attributes?.[group.key]
                      );
                      return (
                        <div className="variant-group" key={group.key}>
                          <div className="variant-group-header">
                            <span className="variant-group-label">
                              {getAttributeDisplayLabel(
                                group.key,
                                product.productCategory
                              )}
                              :
                            </span>
                            {selectedAttrVal && (
                              <span className="variant-selected-badge">
                                {selectedAttrVal}
                              </span>
                            )}
                          </div>
                          <div className="variant-pills-row">
                            {group.values.map((val) => {
                              const isSelected = selectedAttrVal === val;
                              const avail = isAttributeValueAvailable(
                                enabledVariants,
                                selectedVariant,
                                group.key,
                                val
                              );
                              const isFullyOutOfStock =
                                !avail.inStock && !avail.existsForCombo;
                              return (
                                <button
                                  key={val}
                                  type="button"
                                  disabled={!avail.matchingVariant}
                                  onClick={() => handleAttributePick(group.key, val)}
                                  className={`variant-pill-btn ${
                                    isSelected ? "selected" : ""
                                  } ${
                                    !avail.inStock ? "out-of-stock" : ""
                                  } ${isFullyOutOfStock ? "unavailable" : ""}`}
                                  title={
                                    !avail.inStock
                                      ? `${val} (Out of Stock)`
                                      : `${val}`
                                  }
                                >
                                  <span>{val}</span>
                                  {!avail.inStock && (
                                    <small className="variant-pill-oos-tag">
                                      Out of Stock
                                    </small>
                                  )}
                                </button>
                              );
                            })}
                          </div>
                        </div>
                      );
                    })}
                  </div>
                )}
              </div>
            )}

            {/* Stock Status Alert */}
            {isOutOfStock ? (
              <div className="stock-status out-of-stock-alert">
                <LuXCircle className="stock-status-icon" aria-hidden="true" />
                <span>
                  Currently Out of Stock
                  {selectedVariant ? ` (${selectedVariant.label})` : ""}
                </span>
              </div>
            ) : activeStock <= 10 ? (
              <div className="stock-status low-stock-alert">
                <LuAlertCircle className="stock-status-icon" aria-hidden="true" />
                <span>
                  Only {activeStock} left in stock
                  {selectedVariant ? ` for ${selectedVariant.label}` : ""} — order soon
                </span>
              </div>
            ) : (
              <div className="stock-status in-stock-alert">
                <LuCheckCircle2 className="stock-status-icon" aria-hidden="true" />
                <span>
                  In Stock · Ready to Ship
                  {selectedVariant ? ` (${activeStock} available)` : ""}
                </span>
              </div>
            )}

            {/* Purchase Actions */}
            <div className="purchase-controls-box">
              <div className="quantity-selector-row">
                <span className="qty-label">Quantity:</span>
                <div className="qty-counter-group">
                  <button
                    type="button"
                    className="qty-btn"
                    disabled={currentQuantity <= 1}
                    onClick={() => handleSingleProductQuantity("dec", product)}
                    aria-label="Decrease quantity"
                  >
                    <LuMinus />
                  </button>
                  <span className="qty-display">{currentQuantity}</span>
                  <button
                    type="button"
                    className="qty-btn"
                    disabled={isOutOfStock || currentQuantity >= activeStock}
                    onClick={() => handleSingleProductQuantity("inc", product)}
                    aria-label="Increase quantity"
                  >
                    <LuPlus />
                  </button>
                </div>
                <div className="total-price-live" data-testid="single-product-total">
                  Total:{" "}
                  <strong>₹{computedTotalPrice.toLocaleString("en-IN")}</strong>
                </div>
              </div>

              <div className="action-buttons-group">
                <button
                  type="button"
                  className="add-cart-btn-primary"
                  disabled={isOutOfStock}
                  onClick={handleAddToCartClick}
                >
                  <LuShoppingCart className="action-btn-icon" aria-hidden="true" />
                  <span>{isOutOfStock ? "Out of Stock" : "Add to Cart"}</span>
                </button>
                <button
                  type="button"
                  className="buy-now-btn-secondary"
                  disabled={isOutOfStock}
                  onClick={handleCheckoutClick}
                >
                  <LuZap className="action-btn-icon" aria-hidden="true" />
                  <span>Buy Now (Checkout)</span>
                </button>
              </div>
            </div>

            {/* Delivery & Service Details */}
            <div className="delivery-details-list" aria-label="Delivery and return details">
              <div className="delivery-detail-row">
                <span className="delivery-detail-label">
                  <LuTruck className="delivery-row-icon" aria-hidden="true" />
                  Delivery
                </span>
                <div className="delivery-detail-value">
                  {computedTotalPrice >= 500 ? (
                    <>
                      <span className="delivery-free-text">Free Delivery</span>
                      <span className="delivery-meta-sep" aria-hidden="true">·</span>
                      <span className="delivery-note-text">Order qualifies above ₹500</span>
                    </>
                  ) : (
                    <>
                      <span className="delivery-fee-text">₹30 Delivery Charge</span>
                      <span className="delivery-meta-sep" aria-hidden="true">·</span>
                      <span className="delivery-note-text">
                        Free delivery on orders above ₹500
                      </span>
                    </>
                  )}
                </div>
              </div>

              <div className="delivery-detail-row">
                <span className="delivery-detail-label">
                  <LuRotateCcw className="delivery-row-icon" aria-hidden="true" />
                  Returns
                </span>
                <div className="delivery-detail-value">
                  <span className="delivery-note-text">Return &amp; refund eligible</span>
                  <span className="delivery-meta-sep" aria-hidden="true">·</span>
                  <Link to="/return-refund-policy" className="delivery-policy-link">
                    View Policy
                  </Link>
                </div>
              </div>
            </div>

            {/* Product Specifications */}
            {specRows.length > 0 && (
              <div className="product-quick-specs">
                {specRows.map((row) => (
                  <div className="spec-item" key={row.label}>
                    <span className="spec-label">{row.label}</span>
                    <span className="spec-value">{row.value}</span>
                  </div>
                ))}
              </div>
            )}
          </div>
        </div>

        {/* Product Detailed Description & Seller Info */}
        <section className="product-full-details-container" aria-label="Product Description">
          <div className="section-header-bar">
            <div className="section-header-title-group">
              <h2 className="section-heading-text">Product Description</h2>
            </div>
          </div>
          <p className="description-text">
            {product.description || "No additional description available."}
          </p>

          {product.sellerInformation && (
            <div className="seller-info-block">
              <h3 className="seller-heading">Seller Information</h3>
              <p className="seller-text">{product.sellerInformation}</p>
            </div>
          )}
        </section>

        {/* Similar Products Reference Section */}
        {relatedProducts.length > 0 && (
          <section
            className="related-products-section"
            aria-label="Similar Products"
          >
            <div className="section-header-bar">
              <div className="section-header-title-group">
                <h2 className="section-heading-text">Similar Products</h2>
                <span className="section-subtitle-text">
                  More from {formatCategoryTitle(product.productCategory)}
                </span>
              </div>
              {product.productCategory && (
                <Link
                  to={`/category/${encodeURIComponent(product.productCategory)}`}
                  className="section-view-all-btn"
                >
                  <span>View All</span>
                  <LuChevronRight className="section-view-all-icon" aria-hidden="true" />
                </Link>
              )}
            </div>
            <div className="product-grid related-products-grid">
              {relatedProducts.map((item, idx) => (
                <ProductCard key={item._id} product={item} index={idx} />
              ))}
            </div>
          </section>
        )}
      </div>
    </div>
  );
};

export default SingleProduct;
