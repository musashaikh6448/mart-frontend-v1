// Import necessary dependencies
import React, { useState, useEffect, useContext } from "react";
import axios from "axios";
import { FaMinus, FaPlus } from "react-icons/fa";
import { Link, useLocation, useParams, useNavigate } from "react-router-dom";
import "slick-carousel/slick/slick.css";
import "slick-carousel/slick/slick-theme.css";
import "../Assets/Styles/SingleProduct.css"; // Import the CSS file
import { Context } from "../common/Context";
import { IoShareSocial } from "react-icons/io5";
import Swal from "sweetalert2";
import { Base_Url, getAllProductAPI } from "../common/Apis";
import ProductCard from "../common/ProductCard";
import { getRelatedProducts } from "./mainProductUtils";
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

// SingleProduct component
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

  // Effect to fetch product data based on the product ID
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

  // Effect to fetch similar products from the same category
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
      <div className="product-container loader-product-container">
        <div className="preloader">
          <svg
            className="cart"
            role="img"
            aria-label="Shopping cart line animation"
            viewBox="0 0 128 128"
            width="128px"
            height="128px"
            xmlns="http://www.w3.org/2000/svg"
          >
            <g
              fill="none"
              strokeLinecap="round"
              strokeLinejoin="round"
              strokeWidth="8"
            >
              <g className="cart__track" stroke="hsla(0,10%,10%,0.1)">
                <polyline points="4,4 21,4 26,22 124,22 112,64 35,64 39,80 106,80" />
                <circle cx="43" cy="111" r="13" />
                <circle cx="102" cy="111" r="13" />
              </g>
              <g className="cart__lines" stroke="currentColor">
                <polyline
                  className="cart__top"
                  points="4,4 21,4 26,22 124,22 112,64 35,64 39,80 106,80"
                  strokeDasharray="338 338"
                  strokeDashoffset="-338"
                />
                <g className="cart__wheel1" transform="rotate(-90,43,111)">
                  <circle
                    className="cart__wheel-stroke"
                    cx="43"
                    cy="111"
                    r="13"
                    strokeDasharray="81.68 81.68"
                    strokeDashoffset="81.68"
                  />
                </g>
                <g className="cart__wheel2" transform="rotate(90,102,111)">
                  <circle
                    className="cart__wheel-stroke"
                    cx="102"
                    cy="111"
                    r="13"
                    strokeDasharray="81.68 81.68"
                    strokeDashoffset="81.68"
                  />
                </g>
              </g>
            </g>
          </svg>
          <div className="preloader__text">
            <p className="preloader__msg">Loading product details...</p>
          </div>
        </div>
      </div>
    );
  }

  // Destructure product data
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
          title: "Link Copied!",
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

  return (
    <div className="single-product-page-wrapper">
      <ToastContainer />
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
        </div>

        {/* Right Column: Product Info & Purchase Box */}
        <div className="product-info-section">
          <div className="product-header-row">
            <span className="product-brand-tag">{product.productBrand || product.header}</span>
            <button className="share-btn" onClick={handleShare} title="Share product">
              <IoShareSocial className="share-icon" /> Share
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

          {/* Stock Alert */}
          {isOutOfStock ? (
            <div className="stock-status out-of-stock-alert">
              ❌ Currently Out of Stock
              {selectedVariant ? ` (${selectedVariant.label})` : ""}
            </div>
          ) : activeStock <= 10 ? (
            <div className="stock-status low-stock-alert">
              ⚡ Only {activeStock} left in stock
              {selectedVariant ? ` for ${selectedVariant.label}` : ""} - order soon!
            </div>
          ) : (
            <div className="stock-status in-stock-alert">
              ✓ In Stock (Ready to Ship{selectedVariant ? ` · ${activeStock} available` : ""})
            </div>
          )}

          {/* Product Specifications Summary */}
          <div className="product-quick-specs">
            {product.productCategory && (
              <div className="spec-item">
                <span className="spec-label">Category:</span>
                <span className="spec-value">{product.productCategory}</span>
              </div>
            )}
            {product.productType && (
              <div className="spec-item">
                <span className="spec-label">Type:</span>
                <span className="spec-value">{product.productType}</span>
              </div>
            )}
            {(selectedVariant?.attributes?.color || product.color) && (
              <div className="spec-item">
                <span className="spec-label">Color:</span>
                <span className="spec-value">
                  {selectedVariant?.attributes?.color || product.color}
                </span>
              </div>
            )}
            {(selectedVariant?.attributes?.size ||
              selectedVariant?.attributes?.shoeSize ||
              product.size) && (
              <div className="spec-item">
                <span className="spec-label">Size:</span>
                <span className="spec-value">
                  {selectedVariant?.attributes?.size ||
                    selectedVariant?.attributes?.shoeSize ||
                    product.size}
                </span>
              </div>
            )}
            {(selectedVariant?.attributes?.material || product.material) && (
              <div className="spec-item">
                <span className="spec-label">Material:</span>
                <span className="spec-value">
                  {selectedVariant?.attributes?.material || product.material}
                </span>
              </div>
            )}
            {selectedVariant?.attributes?.capacity && (
              <div className="spec-item">
                <span className="spec-label">Capacity:</span>
                <span className="spec-value">
                  {selectedVariant.attributes.capacity}
                </span>
              </div>
            )}
            {selectedVariant?.attributes?.packSize && (
              <div className="spec-item">
                <span className="spec-label">Pack:</span>
                <span className="spec-value">
                  {selectedVariant.attributes.packSize}
                </span>
              </div>
            )}
            {selectedVariant?.attributes?.weight && (
              <div className="spec-item">
                <span className="spec-label">Weight:</span>
                <span className="spec-value">
                  {selectedVariant.attributes.weight}
                </span>
              </div>
            )}
            {Boolean(product.packetweight) && product.unitOfMeasure && (
              <div className="spec-item">
                <span className="spec-label">Weight/Size:</span>
                <span className="spec-value">{product.packetweight} {product.unitOfMeasure}</span>
              </div>
            )}
          </div>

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
                >
                  <FaMinus />
                </button>
                <span className="qty-display">{currentQuantity}</span>
                <button
                  type="button"
                  className="qty-btn"
                  disabled={isOutOfStock || currentQuantity >= activeStock}
                  onClick={() => handleSingleProductQuantity("inc", product)}
                >
                  <FaPlus />
                </button>
              </div>
              <div className="total-price-live" data-testid="single-product-total">
                Total:{" "}
                <strong>₹{computedTotalPrice.toLocaleString("en-IN")}</strong>
              </div>
            </div>

            <div className="action-buttons-group">
              <button
                className="add-cart-btn-primary"
                disabled={isOutOfStock}
                onClick={handleAddToCartClick}
              >
                {isOutOfStock ? "Out of Stock" : "Add to Cart"}
              </button>
              <button
                className="buy-now-btn-secondary"
                disabled={isOutOfStock}
                onClick={handleCheckoutClick}
              >
                Buy Now (Checkout)
              </button>
            </div>
          </div>

          {/* Delivery Policy Note */}
          <div className="delivery-info-banner">
            <div className="delivery-icon">🚚</div>
            <div className="delivery-text">
              <strong>Free Delivery</strong> on orders above ₹500
              <br />
              <small>Nominal ₹30 delivery charge for orders under ₹500</small>
            </div>
          </div>
        </div>
      </div>

      {/* Product Detailed Description & Seller Info */}
      <div className="product-full-details-container">
        <div className="details-tab-content">
          <h2 className="section-heading">Product Description</h2>
          <p className="description-text">{product.description || "No additional description available."}</p>

          {product.sellerInformation && (
            <div className="seller-info-block">
              <h3 className="seller-heading">Seller Information</h3>
              <p className="seller-text">{product.sellerInformation}</p>
            </div>
          )}
        </div>
      </div>

      {/* Similar Products Reference Section */}
      {relatedProducts.length > 0 && (
        <section
          className="related-products-section"
          aria-label="Similar Products"
        >
          <div className="related-products-header">
            <div>
              <h2 className="related-products-title">Similar Products</h2>
              <p className="related-products-subtitle">
                More from {product.productCategory}
              </p>
            </div>
            {product.productCategory && (
              <Link
                to={`/category/${encodeURIComponent(product.productCategory)}`}
                className="related-view-all-btn"
              >
                View All &rarr;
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
  );
};

export default SingleProduct;
