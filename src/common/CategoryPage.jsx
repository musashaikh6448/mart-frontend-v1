import React, { useEffect, useMemo, useContext } from "react";
import "../App.css";
import { useParams, useLocation } from "react-router-dom";
import { Context } from "../common/Context";
import translations from "../common/Languages.json";
import ProductCard from "./ProductCard";
import { formatCategoryTitle } from "../Pages/mainProductUtils";

const CategoryPage = () => {
  const location = useLocation();
  const { category } = useParams();
  const { products, productsLoading: loading, ToastContainer } = useContext(Context);

  const decodedCategory = decodeURIComponent(category || "");

  useEffect(() => {
    window.scrollTo(0, 0);
  }, [location.pathname]);

  const categoryProducts = useMemo(() => {
    const productsList = Array.isArray(products) ? products : [];
    const target = decodedCategory.trim().toLowerCase();
    return productsList.filter(
      (product) =>
        product?.productCategory &&
        product.productCategory.trim().toLowerCase() === target
    );
  }, [products, decodedCategory]);

  if (loading) {
    return (
      <div className="category-page-shell">
        <ToastContainer />
        <div className="category-page-card">
          <div className="product-grid">
            {[...Array(8)].map((_, index) => (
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
        </div>
      </div>
    );
  }

  const categoryTranslations = translations.translations?.[decodedCategory];
  const translationLine = [
    categoryTranslations?.mr?.trim(),
    categoryTranslations?.ur?.trim(),
  ]
    .filter(Boolean)
    .join(" / ");

  const displayTitle =
    decodedCategory && decodedCategory !== "undefined"
      ? formatCategoryTitle(decodedCategory)
      : "Products";

  return (
    <div className="category-page-shell">
      <ToastContainer />

      <div className="category-page-card">
        <div className="section-header-bar category-page-header">
          <div className="section-header-title-group">
            <h1 className="section-heading-text">{displayTitle}</h1>
            {translationLine && (
              <span className="section-subtitle-text">{translationLine}</span>
            )}
          </div>
          <span className="category-count-label">
            {categoryProducts.length}{" "}
            {categoryProducts.length === 1 ? "Product" : "Products"}
          </span>
        </div>

        <div className="product-grid">
          {categoryProducts.map((product, index) => (
            <ProductCard
              key={product?._id || index}
              product={product}
              index={index}
            />
          ))}
        </div>
      </div>
    </div>
  );
};

export default CategoryPage;
