import React, { useEffect, useRef, useState } from "react";
import Slider from "react-slick";
import { Link } from "react-router-dom";
import { FaChevronLeft, FaChevronRight } from "react-icons/fa";
import "slick-carousel/slick/slick.css";
import "slick-carousel/slick/slick-theme.css";
import "../Assets/Styles/DealsOfDay.css";
import "../App.css";
import { Base_Url, getAllProductAPI } from "./Apis";

const DealOfTheDay = () => {
  const [products, setProducts] = useState([]);
  const sliderRef = useRef(null);

  useEffect(() => {
    fetch(`${Base_Url}${getAllProductAPI}`)
      .then((response) => response.json())
      .then((data) => {
        const list = Array.isArray(data?.products) ? data.products : [];
        const dealOfDayProducts = list.filter((product) => product.dealOfDay);
        setProducts(dealOfDayProducts);
      })
      .catch((error) => console.error("Error fetching data:", error));
  }, []);

  if (products.length === 0) {
    return null;
  }

  const sliderSettings = {
    dots: false,
    infinite: products.length > 5,
    speed: 550,
    cssEase: "cubic-bezier(0.22, 1, 0.36, 1)",
    autoplay: true,
    autoplaySpeed: 3800,
    pauseOnHover: true,
    swipeToSlide: true,
    touchThreshold: 12,
    slidesToShow: 5,
    slidesToScroll: 1,
    arrows: false,
    className: "deals-of-the-day-setting",
    responsive: [
      {
        breakpoint: 1200,
        settings: {
          slidesToShow: 4,
          slidesToScroll: 1,
        },
      },
      {
        breakpoint: 992,
        settings: {
          slidesToShow: 3,
          slidesToScroll: 1,
        },
      },
      {
        breakpoint: 640,
        settings: {
          slidesToShow: 2,
          slidesToScroll: 1,
        },
      },
    ],
  };

  return (
    <section className="deal-of-the-day-container" aria-label="Deals of the Day">
      <div className="section-header-bar">
        <div className="section-header-title-group">
          <h2 className="section-heading-text">Deals of the Day</h2>
          <span className="section-subtitle-text">
            Featured savings across popular categories
          </span>
        </div>

        <div className="section-nav-controls">
          <button
            type="button"
            className="section-scroll-arrow-btn"
            onClick={() => sliderRef.current?.slickPrev()}
            aria-label="Previous deals"
          >
            <FaChevronLeft />
          </button>
          <button
            type="button"
            className="section-scroll-arrow-btn"
            onClick={() => sliderRef.current?.slickNext()}
            aria-label="Next deals"
          >
            <FaChevronRight />
          </button>
        </div>
      </div>

      <div className="deal-of-the-day-slider-container">
        <Slider ref={sliderRef} {...sliderSettings}>
          {products.map((product) => {
            const offerPrice = Number(product?.offerPrice || 0);
            const mrp = Number(product?.mrp || 0);
            const hasDiscount = mrp > offerPrice && mrp > 0;
            const discountPercent = hasDiscount
              ? Math.round(((mrp - offerPrice) / mrp) * 100)
              : 0;
            const primaryImage = product?.imageURL?.[0] || "";

            return (
              <div key={product._id} className="deal-of-the-day-card">
                <Link
                  to={`/single-product/${product._id}`}
                  className="deal-card-link"
                >
                  <div className="card-image-wrapper">
                    {hasDiscount && (
                      <span className="deal-card-badge">
                        {discountPercent}% OFF
                      </span>
                    )}
                    <img
                      src={primaryImage}
                      alt={product.productName}
                      className="card-image"
                      loading="lazy"
                    />
                  </div>
                  <div className="card-details">
                    <h3
                      className="deal-product-title"
                      title={product.productName}
                    >
                      {product.productName}
                    </h3>
                    <div className="deal-price-row">
                      <span className="real-price">
                        ₹{offerPrice.toLocaleString("en-IN")}
                      </span>
                      {hasDiscount && (
                        <del className="deal-mrp-price">
                          ₹{mrp.toLocaleString("en-IN")}
                        </del>
                      )}
                    </div>
                  </div>
                </Link>
              </div>
            );
          })}
        </Slider>
      </div>
    </section>
  );
};

export default DealOfTheDay;
