import React, { useCallback, useContext, useEffect, useMemo, useRef, useState } from "react";
import { useNavigate } from "react-router-dom";
import { FaChevronLeft, FaChevronRight } from "react-icons/fa";
import "../Assets/Styles/CategoryContent.css";
import { Context } from "./Context";
import { formatCategoryTitle } from "../Pages/mainProductUtils";

const CategoryContent = () => {
  const { products } = useContext(Context);
  const [brokenImages, setBrokenImages] = useState({});
  const [canScrollLeft, setCanScrollLeft] = useState(false);
  const [canScrollRight, setCanScrollRight] = useState(false);
  const listRef = useRef(null);
  const navigate = useNavigate();

  const categories = useMemo(
    () => [
      ...new Set(
        (Array.isArray(products) ? products : [])
          .map((product) => product?.productCategory)
          .filter((cat) => cat && cat !== "undefined" && cat !== "null")
      ),
    ],
    [products]
  );

  const updateScrollState = useCallback(() => {
    const el = listRef.current;
    if (!el) return;
    setCanScrollLeft(el.scrollLeft > 4);
    setCanScrollRight(el.scrollLeft + el.clientWidth < el.scrollWidth - 4);
  }, []);

  useEffect(() => {
    updateScrollState();
    window.addEventListener("resize", updateScrollState);
    return () => window.removeEventListener("resize", updateScrollState);
  }, [categories, updateScrollState]);

  const handleCategoryClick = (category) => {
    navigate(`/category/${encodeURIComponent(category)}`);
  };

  const handleScrollStrip = (direction) => {
    if (!listRef.current) return;
    listRef.current.scrollBy({
      left: direction * 420,
      behavior: "smooth",
    });
  };

  return (
    <section
      className="category-product-list-container"
      aria-label="Shop by Category"
    >
      <div className="section-header-bar">
        <div className="section-header-title-group">
          <h2 className="section-heading-text">Shop by Category</h2>
        </div>

        <div className="section-nav-controls">
          <button
            type="button"
            className="section-scroll-arrow-btn"
            onClick={() => handleScrollStrip(-1)}
            disabled={!canScrollLeft}
            aria-label="Scroll categories left"
          >
            <FaChevronLeft />
          </button>
          <button
            type="button"
            className="section-scroll-arrow-btn"
            onClick={() => handleScrollStrip(1)}
            disabled={!canScrollRight}
            aria-label="Scroll categories right"
          >
            <FaChevronRight />
          </button>
        </div>
      </div>

      <div className="category-strip-viewport">
        {canScrollLeft && (
          <button
            type="button"
            className="category-edge-arrow prev"
            onClick={() => handleScrollStrip(-1)}
            aria-label="Scroll categories left"
          >
            <FaChevronLeft />
          </button>
        )}

        <ul
          className="category-product-list category-has-scrollbar"
          ref={listRef}
          onScroll={updateScrollState}
        >
        {categories.map((category, index) => {
          const categoryProduct = products.find(
            (product) =>
              product?.productCategory &&
              product.productCategory.trim().toLowerCase() ===
                String(category).trim().toLowerCase()
          );
          const categoryImg = categoryProduct?.imageURL?.[0] || "";
          const formattedTitle = formatCategoryTitle(category);
          const showFallback = !categoryImg || brokenImages[category];

          return (
            <li
              key={index}
              className="category-product-item"
              onClick={() => handleCategoryClick(category)}
            >
              <div className="category-product-info">
                {!showFallback ? (
                  <img
                    src={categoryImg}
                    alt={formattedTitle}
                    className="category-product-image"
                    loading="lazy"
                    decoding="async"
                    onError={() =>
                      setBrokenImages((prev) => ({ ...prev, [category]: true }))
                    }
                  />
                ) : (
                  <div className="category-product-image fallback-category-img">
                    {formattedTitle.charAt(0)}
                  </div>
                )}
                <div className="category-product-category">{formattedTitle}</div>
              </div>
            </li>
          );
        })}
        </ul>

        {canScrollRight && (
          <button
            type="button"
            className="category-edge-arrow next"
            onClick={() => handleScrollStrip(1)}
            aria-label="Scroll categories right"
          >
            <FaChevronRight />
          </button>
        )}
      </div>
    </section>
  );
};

export default CategoryContent;
