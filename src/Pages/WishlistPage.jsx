import React, { useContext, useEffect, useMemo } from "react";
import { Link, useLocation } from "react-router-dom";
import { FaHeart, FaTrashAlt } from "react-icons/fa";
import "../App.css";
import { Context } from "../common/Context";
import ProductCard from "../common/ProductCard";

const WishlistPage = () => {
  const location = useLocation();
  const {
    products,
    productsLoading,
    wishlistIds,
    clearWishlist,
    ToastContainer,
  } = useContext(Context);

  useEffect(() => {
    window.scrollTo(0, 0);
  }, [location.pathname]);

  const wishlistedProducts = useMemo(() => {
    if (!Array.isArray(wishlistIds) || wishlistIds.length === 0) return [];
    const wishSet = new Set(wishlistIds.map((id) => String(id)));
    return (Array.isArray(products) ? products : []).filter(
      (item) => item?._id && wishSet.has(String(item._id))
    );
  }, [products, wishlistIds]);

  return (
    <div className="category-page-shell">
      <ToastContainer />

      <div className="category-page-card">
        <div className="section-header-bar category-page-header">
          <div className="section-header-title-group">
            <h1 className="section-heading-text">My Wishlist</h1>
            <span className="section-subtitle-text">
              Saved products for quick access and purchase
            </span>
          </div>

          <div className="section-nav-controls" style={{ gap: "10px" }}>
            <span className="category-count-label">
              {wishlistedProducts.length}{" "}
              {wishlistedProducts.length === 1 ? "Item" : "Items"}
            </span>
            {wishlistedProducts.length > 0 && (
              <button
                type="button"
                className="section-view-all-btn"
                onClick={clearWishlist}
              >
                <FaTrashAlt style={{ fontSize: "11px" }} />
                <span>Clear All</span>
              </button>
            )}
          </div>
        </div>

        {productsLoading ? (
          <div className="product-grid">
            {[...Array(4)].map((_, index) => (
              <div className="product-skeleton-card" key={index} aria-hidden="true">
                <div className="product-skeleton-img" />
                <div className="product-skeleton-body">
                  <div className="product-skeleton-line short" />
                  <div className="product-skeleton-line" />
                  <div className="product-skeleton-line medium" />
                </div>
              </div>
            ))}
          </div>
        ) : wishlistedProducts.length === 0 ? (
          <div
            style={{
              textAlign: "center",
              padding: "44px 16px",
              color: "#475569",
            }}
          >
            <FaHeart
              style={{
                fontSize: "34px",
                color: "#cbd5e1",
                margin: "0 auto 12px",
              }}
            />
            <h2
              style={{
                fontSize: "18px",
                fontWeight: 700,
                color: "#0f172a",
                marginBottom: "6px",
              }}
            >
              Your wishlist is empty
            </h2>
            <p style={{ fontSize: "14px", marginBottom: "18px" }}>
              Tap the heart icon on any product to save it here.
            </p>
            <Link
              to="/"
              className="section-view-all-btn"
              style={{
                display: "inline-flex",
                backgroundColor: "#004aad",
                color: "#ffffff",
                borderColor: "#004aad",
                padding: "9px 18px",
              }}
            >
              Continue Shopping
            </Link>
          </div>
        ) : (
          <div className="product-grid">
            {wishlistedProducts.map((product, index) => (
              <ProductCard
                key={product?._id || index}
                product={product}
                index={index}
              />
            ))}
          </div>
        )}
      </div>
    </div>
  );
};

export default WishlistPage;
