import React, { useEffect, useRef, useState } from "react";
import { useNavigate } from "react-router-dom";
import { FaChevronLeft, FaChevronRight } from "react-icons/fa";
import "../Assets/Styles/CategoryContent.css";
import { Base_Url, getAllProductAPI } from "./Apis";
import { formatCategoryTitle } from "../Pages/mainProductUtils";

const CategoryContent = () => {
  const [categories, setCategories] = useState([]);
  const [products, setProducts] = useState([]);
  const [brokenImages, setBrokenImages] = useState({});
  const listRef = useRef(null);
  const navigate = useNavigate();

  useEffect(() => {
    const fetchData = async () => {
      try {
        const response = await fetch(`${Base_Url}${getAllProductAPI}`);
        const data = await response.json();
        const productsList = Array.isArray(data?.products) ? data.products : [];
        const uniqueCategories = [
          ...new Set(
            productsList
              .map((product) => product?.productCategory)
              .filter((cat) => cat && cat !== "undefined" && cat !== "null")
          ),
        ];
        setCategories(uniqueCategories);
        setProducts(productsList);
      } catch (error) {
        console.error("Error fetching data:", error);
      }
    };

    fetchData();
  }, []);

  const handleCategoryClick = (category) => {
    navigate(`/category/${encodeURIComponent(category)}`);
  };

  const handleScrollStrip = (direction) => {
    if (!listRef.current) return;
    listRef.current.scrollBy({
      left: direction * 340,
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
            aria-label="Scroll categories left"
          >
            <FaChevronLeft />
          </button>
          <button
            type="button"
            className="section-scroll-arrow-btn"
            onClick={() => handleScrollStrip(1)}
            aria-label="Scroll categories right"
          >
            <FaChevronRight />
          </button>
        </div>
      </div>

      <ul
        className="category-product-list category-has-scrollbar"
        ref={listRef}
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
    </section>
  );
};

export default CategoryContent;
