import React, { useEffect, useState, useContext } from "react";
import axios from "axios";
import "../App.css";
import { useParams, useLocation } from "react-router-dom";
import { Context } from "../common/Context";
import { Base_Url, getAllProductAPI } from "./Apis";
import translations from "../common/Languages.json";
import ProductCard from "./ProductCard";
import { formatCategoryTitle } from "../Pages/mainProductUtils";

const CategoryPage = () => {
  const location = useLocation();
  const { category } = useParams();
  const [categoryProducts, setCategoryProducts] = useState([]);
  const [loading, setLoading] = useState(true);
  const { ToastContainer } = useContext(Context);

  const decodedCategory = decodeURIComponent(category || "");

  useEffect(() => {
    window.scrollTo(0, 0);
  }, [location.pathname]);

  useEffect(() => {
    const fetchCategoryProducts = async () => {
      try {
        const response = await axios.get(`${Base_Url}${getAllProductAPI}`);
        const productsList = response?.data?.products || [];
        const filteredProducts = productsList.filter(
          (product) =>
            product?.productCategory &&
            product.productCategory.trim().toLowerCase() ===
              decodedCategory.trim().toLowerCase()
        );
        setCategoryProducts(filteredProducts);
        setLoading(false);
      } catch (error) {
        console.error("Error fetching category products:", error);
        setLoading(false);
      }
    };

    fetchCategoryProducts();
  }, [category, decodedCategory]);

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
