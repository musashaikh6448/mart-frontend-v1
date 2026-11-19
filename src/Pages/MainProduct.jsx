// Import necessary modules and components
import React, { useContext, useEffect, useState } from "react";
import axios from "axios";
import { Link, useLocation, useNavigate } from "react-router-dom";
import { FaRegEye } from "react-icons/fa";
import { IoIosAddCircle } from "react-icons/io";
import "../App.css";
import { Context } from "../common/Context";
import translations from "../common/Languages.json";
import { Base_Url, getAllProductAPI } from "../common/Apis";
import {
  getProductDisplayName,
  getProductImageUrls,
  normalizeProducts,
} from "./mainProductUtils";
import ProductCard from "../common/ProductCard";

const ProductMain = () => {
  const location = useLocation();

  const getCategoryProducts = (category, isMobile) => {
    const maxProducts = isMobile ? 4 : 12;
    const normalizedProducts = normalizeProducts(products);
    const filteredProducts = normalizedProducts.filter(
      (product) => product?.productCategory === category
    );
    return [...filteredProducts].reverse().slice(0, maxProducts);
  };

  useEffect(() => {
    window.scrollTo(0, 0);
  }, [location.pathname]);

  const [products, setProducts] = useState([]);
  const [loading, setLoading] = useState(true);
  const navigate = useNavigate();
  const { handleAddToCart, ToastContainer, quantity, handleBuyNow } =
    useContext(Context);

  // Fetch products on component mount
  useEffect(() => {
    const fetchProducts = async () => {
      try {
        const response = await axios.get(`${Base_Url}${getAllProductAPI}`);
        setProducts(normalizeProducts(response?.data?.products));
        setLoading(false);
      } catch (err) {
        console.error("Error fetching products:", err);
        setLoading(false);
      }
    };

    fetchProducts();
  }, []);

  // Render skeleton loading effect
  if (loading) {
    return (
      <div className="product-main notification-toadt">
        <ToastContainer />

        <div className="product-grid">
          {[...Array(12)].map((_, index) => (
            <div className="showcase skeleton" key={index}>
              <div className="showcase-banner">
                <div className="skeleton-img default"></div>
                <div className="skeleton-img hover"></div>
                <div className="showcase-actions">
                  <div className="skeleton-btn"></div>
                  <div className="skeleton-btn"></div>
                </div>
              </div>
            </div>
          ))}
        </div>
      </div>
    );
  }

  return (
    <div className="product-main">
      <ToastContainer />

      {Array.from(
        new Set(normalizeProducts(products).map((product) => product?.productCategory))
      )
        .filter(Boolean)
        .map((category) => (
          <div key={category}>
            <h5
              className="heading-of-category"
              onClick={() => {
                navigate(`/category/${category}`);
              }}
            >
              <div>
                {translations.translations[category] &&
                  translations.translations[category]["mr"]}
              </div>
              <div>{category}</div>
              <div>
                {translations.translations[category] &&
                  translations.translations[category]["ur"]}
              </div>
            </h5>

            <div className="product-grid">
              {getCategoryProducts(category, window.innerWidth <= 768).map(
                (product, index) => (
                  <ProductCard
                    key={product?._id || index}
                    product={product}
                    index={index}
                  />
                )
              )}
            </div>

            <div
              style={{
                display: "flex",
                justifyContent: "center",
                marginTop: "20px",
              }}
            >
              <button
                className="viewAll-btn"
                onClick={() => {
                  navigate(`/category/${category}`);
                }}
              >
                View More
              </button>
            </div>
          </div>
        ))}
    </div>
  );
};

export default ProductMain;
