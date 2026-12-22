import React, { useContext, useEffect, useState } from "react";
import { Link, useLocation } from "react-router-dom";
import { FaChevronRight } from "react-icons/fa";
import "../App.css";
import { Context } from "../common/Context";
import translations from "../common/Languages.json";
import { formatCategoryTitle, normalizeProducts } from "./mainProductUtils";
import ProductCard from "../common/ProductCard";

const ProductMain = () => {
  const location = useLocation();
  const [isMobileViewport, setIsMobileViewport] = useState(
    () => window.innerWidth <= 767
  );
  const { products, productsLoading: loading, ToastContainer } = useContext(Context);

  useEffect(() => {
    window.scrollTo(0, 0);
  }, [location.pathname]);

  useEffect(() => {
    const handleResize = () => {
      setIsMobileViewport(window.innerWidth <= 767);
    };
    window.addEventListener("resize", handleResize);
    return () => window.removeEventListener("resize", handleResize);
  }, []);

  const getCategoryProducts = (category) => {
    const maxProducts = isMobileViewport ? 4 : 8;
    const normalizedProducts = normalizeProducts(products);
    const filteredProducts = normalizedProducts.filter(
      (product) => product?.productCategory === category
    );
    return [...filteredProducts].reverse().slice(0, maxProducts);
  };

  if (loading) {
    return (
      <div className="home-catalog-wrapper">
        <ToastContainer />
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
    );
  }

  const categoryList = Array.from(
    new Set(
      normalizeProducts(products).map((product) => product?.productCategory)
    )
  ).filter(Boolean);

  return (
    <div className="home-catalog-wrapper">
      <ToastContainer />

      {categoryList.map((category) => {
        const categoryItems = getCategoryProducts(category);
        const categoryTranslations = translations.translations?.[category];
        const translationLine = [
          categoryTranslations?.mr?.trim(),
          categoryTranslations?.ur?.trim(),
        ]
          .filter(Boolean)
          .join(" / ");

        return (
          <section
            key={category}
            className="home-category-section"
            aria-label={formatCategoryTitle(category)}
          >
            <div className="section-header-bar">
              <div className="section-header-title-group">
                <h2 className="section-heading-text">
                  <Link
                    to={`/category/${encodeURIComponent(category)}`}
                    className="section-heading-link"
                  >
                    {formatCategoryTitle(category)}
                  </Link>
                </h2>
                {translationLine && (
                  <span className="section-subtitle-text">{translationLine}</span>
                )}
              </div>

              <Link
                to={`/category/${encodeURIComponent(category)}`}
                className="section-view-all-btn"
              >
                <span>View All</span>
                <FaChevronRight className="section-view-all-icon" />
              </Link>
            </div>

            <div className="product-grid">
              {categoryItems.map((product, index) => (
                <ProductCard
                  key={product?._id || index}
                  product={product}
                  index={index}
                />
              ))}
            </div>
          </section>
        );
      })}
    </div>
  );
};

export default ProductMain;
