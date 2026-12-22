import React, { useContext, useState, useEffect, useRef } from "react";
import { Link, useNavigate } from "react-router-dom";
import axios from "axios";
import { Context } from "./Context";
import { Base_Url, customerWishlistAPI } from "./Apis";
import "../Assets/Styles/ProductCard.css";
import { FaHeart, FaRegHeart, FaStar, FaShoppingCart, FaBolt } from "react-icons/fa";
import { getProductDisplayName, getProductImageUrls } from "../Pages/mainProductUtils";
import { getDefaultVariant, getEnabledVariants } from "./variantUtils";
import emptyCartImg from "../Assets/Images/emptyCart.jpg";

const ProductCard = ({ product, index }) => {
  const navigate = useNavigate();
  const { handleAddToCart, handleBuyNow } = useContext(Context);
  const [isInWishlist, setIsInWishlist] = useState(false);
  const [imgError, setImgError] = useState(false);
  const [imgLoaded, setImgLoaded] = useState(false);
  const imgRef = useRef(null);

  const customerToken = localStorage.getItem("customerToken");

  useEffect(() => {
    setImgError(false);
    if (imgRef.current?.complete && imgRef.current?.naturalWidth > 0) {
      setImgLoaded(true);
    } else {
      setImgLoaded(false);
    }
  }, [product?._id, product?.imageURL]);

  // Check wishlist state from localStorage
  useEffect(() => {
    try {
      const savedWishlist = JSON.parse(localStorage.getItem("customerWishlist") || "[]");
      setIsInWishlist(savedWishlist.includes(product?._id));
    } catch (e) {
      setIsInWishlist(false);
    }
  }, [product?._id]);

  if (!product) return null;

  const displayName = getProductDisplayName(product) || "Product";
  const images = getProductImageUrls(product);
  const primaryImage = (!imgError && images.length > 0) ? images[0] : emptyCartImg;
  const secondaryImage = (!imgError && images.length > 1) ? images[1] : primaryImage;

  const offerPrice = Number(product?.offerPrice || 0);
  const mrp = Number(product?.mrp || 0);
  const hasDiscount = mrp > offerPrice && mrp > 0;
  const discountPercent = hasDiscount ? Math.round(((mrp - offerPrice) / mrp) * 100) : 0;

  const enabledVariants = getEnabledVariants(product);
  const defaultVariant = getDefaultVariant(product);
  const hasMultipleVariants = enabledVariants.length > 1;
  const minVariantPrice = hasMultipleVariants
    ? Math.min(...enabledVariants.map((v) => Number(v.price ?? offerPrice)))
    : offerPrice;
  const isOutOfStock =
    enabledVariants.length > 0
      ? !enabledVariants.some((v) => Number(v.stock || 0) > 0)
      : product?.availableStockQty !== undefined &&
        product?.availableStockQty !== null &&
        product?.availableStockQty <= 0;
  const brandName = product?.productBrand || product?.productCategory || "";

  // Wishlist toggle handler
  const handleWishlistToggle = async (e) => {
    e.preventDefault();
    e.stopPropagation();

    const newStatus = !isInWishlist;
    setIsInWishlist(newStatus);

    try {
      let savedWishlist = JSON.parse(localStorage.getItem("customerWishlist") || "[]");
      if (newStatus) {
        if (!savedWishlist.includes(product._id)) savedWishlist.push(product._id);
      } else {
        savedWishlist = savedWishlist.filter((id) => id !== product._id);
      }
      localStorage.setItem("customerWishlist", JSON.stringify(savedWishlist));

      if (customerToken) {
        if (newStatus) {
          await axios.post(
            `${Base_Url}${customerWishlistAPI}`,
            { productId: product._id },
            { headers: { Authorization: `Bearer ${customerToken}` } }
          );
        } else {
          await axios.delete(
            `${Base_Url}${customerWishlistAPI}/${product._id}`,
            { headers: { Authorization: `Bearer ${customerToken}` } }
          );
        }
      }
    } catch (err) {
      console.warn("Wishlist sync notice:", err);
    }
  };

  const onCardClick = (e) => {
    // Avoid double navigation when inner Link or action button is clicked
    if (e.target.closest("button, a")) return;
    navigate(`/single-product/${product._id}`);
  };

  return (
    <div className="product-card-item" onClick={onCardClick}>
      {/* Top Badges */}
      <div className="product-card-badge-left">
        {hasDiscount && (
          <span className="badge-discount-percent">{discountPercent}% OFF</span>
        )}
        {product?.dealOfDay && <span className="badge-deal-day">Deal</span>}
        {isOutOfStock && <span className="badge-out-of-stock">Out of Stock</span>}
      </div>

      {/* Wishlist Button */}
      <button
        type="button"
        className={`product-card-wishlist-btn ${isInWishlist ? "active" : ""}`}
        onClick={handleWishlistToggle}
        title={isInWishlist ? "Remove from wishlist" : "Add to wishlist"}
      >
        {isInWishlist ? <FaHeart /> : <FaRegHeart />}
      </button>

      {/* Image Wrapper */}
      <div
        className={`product-card-img-wrapper ${!imgLoaded ? "is-loading" : ""} ${
          images.length > 1 ? "has-hover-img" : ""
        }`}
      >
        <Link to={`/single-product/${product._id}`} className="product-card-img-link">
          <img
            ref={imgRef}
            src={primaryImage}
            alt={displayName}
            className={`product-card-img primary-img ${imgLoaded ? "loaded" : ""}`}
            onLoad={() => setImgLoaded(true)}
            onError={() => {
              setImgError(true);
              setImgLoaded(true);
            }}
            loading="lazy"
            decoding="async"
          />
          {images.length > 1 && (
            <img
              src={secondaryImage}
              alt={`${displayName} hover`}
              className="product-card-img hover-img"
              loading="lazy"
              decoding="async"
            />
          )}
        </Link>
      </div>

      {/* Content Body */}
      <div className="product-card-body">
        <div className="product-card-info-top">
          {brandName && (
            <div className="product-card-brand-row">
              <span className="product-card-brand-tag">{brandName}</span>
            </div>
          )}

          <Link to={`/single-product/${product._id}`} className="product-card-title-link">
            <h3 className="product-card-title" title={displayName}>
              {displayName}
            </h3>
          </Link>

          {hasMultipleVariants && (
            <span className="product-card-variant-hint">
              {enabledVariants.length} options · From ₹{minVariantPrice.toLocaleString("en-IN")}
            </span>
          )}

          {/* Rating if available */}
          {product?.rating > 0 && (
            <div className="product-card-rating-row">
              <span className="product-rating-pill">
                {product.rating} <FaStar style={{ fontSize: "9px" }} />
              </span>
              {product?.numReviews > 0 && (
                <span className="product-rating-count">({product.numReviews})</span>
              )}
            </div>
          )}
        </div>

        <div className="product-card-bottom">
          {/* Price Row */}
          <div className="product-card-price-row">
            <span className="product-card-selling-price">
              ₹{offerPrice.toLocaleString("en-IN")}
            </span>
            {hasDiscount && (
              <>
                <del className="product-card-original-mrp">
                  ₹{mrp.toLocaleString("en-IN")}
                </del>
                <span className="product-card-save-text">
                  Save ₹{(mrp - offerPrice).toLocaleString("en-IN")}
                </span>
              </>
            )}
          </div>

          {/* Action Button Group */}
          <div className="product-card-btn-group">
            <button
              type="button"
              className="btn-card-add-cart"
              disabled={isOutOfStock}
              onClick={(e) => {
                e.stopPropagation();
                handleAddToCart(product, 1, defaultVariant);
              }}
              title="Add to Cart"
            >
              <FaShoppingCart className="btn-card-icon" />
              <span>Add</span>
            </button>

            <button
              type="button"
              className="btn-card-buy-now"
              disabled={isOutOfStock}
              onClick={(e) => {
                e.stopPropagation();
                handleBuyNow(product);
              }}
              title="Buy Now"
            >
              <FaBolt className="btn-card-icon" />
              <span>Buy Now</span>
            </button>
          </div>
        </div>
      </div>
    </div>
  );
};

export default ProductCard;
