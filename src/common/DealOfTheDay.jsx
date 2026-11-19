import React, { useState, useEffect } from "react";
import Slider from "react-slick";
import { Link } from "react-router-dom";
import "slick-carousel/slick/slick.css";
import "slick-carousel/slick/slick-theme.css";
import "../Assets/Styles/DealsOfDay.css";
import "../App.css";
import { Base_Url, getAllProductAPI } from "./Apis";
 
const DealOfTheDay = () => {
  const [products, setProducts] = useState([]);

  useEffect(() => {
    // Fetch data from the API
    fetch(`${Base_Url}${getAllProductAPI}`)
      .then((response) => response.json())
      .then((data) => {
        // Filter products with "dealOfDay" set to true
        const dealOfDayProducts = data.products.filter(
          (product) => product.dealOfDay
        );

        // Set the filtered products to the state
        setProducts(dealOfDayProducts);
      })
      .catch((error) => console.error("Error fetching data:", error));
  }, []);

  // If there are no products, hide the container
  if (products.length === 0) {
    return null; // or return an empty component
  }

  const truncateProductName = (name) => {
    const words = name.split(" ");
    if (words.length > 1) {
      return words.slice(0, 3).join(" ") + "...";
    }
    return name;
  };

  const sliderSettings = {
    dots: false,
    infinite: true,
    speed: 800,
    autoplay: true,
    autoplaySpeed: 3000,
    className: "deals-of-the-day-setting",
    responsive: [
      {
        breakpoint: 768,
        settings: {
          slidesToShow: 2, // Display 2 cards on mobile screens
          slidesToScroll: 1,
        },
      },
      {
        breakpoint: 1024,
        settings: {
          slidesToShow: 3, // Display 3 cards on tablets
          slidesToScroll: 1,
        },
      },
      {
        breakpoint: 1440,
        settings: {
          slidesToShow: 4, // Display 4 cards on small desktops
          slidesToScroll: 1,
        },
      },
      {
        breakpoint: 1920, // Large desktops and beyond
        settings: {
          slidesToShow: 6, // Display 6 cards on larger screens
          slidesToScroll: 1,
        },
      },
    ],
  };
  

  return (
    <div className="deal-of-the-day-container">
      <h2 className="deal-of-the-day-heading">Today's Special Deals</h2>
      <div className="deal-of-the-day-slider-container">
        <Slider {...sliderSettings}>
          {products.map((product) => {
            const offerPrice = Number(product?.offerPrice || 0);
            const mrp = Number(product?.mrp || 0);
            const hasDiscount = mrp > offerPrice && mrp > 0;
            const discountPercent = hasDiscount ? Math.round(((mrp - offerPrice) / mrp) * 100) : 0;
            const primaryImage = product?.imageURL?.[0] || "";

            return (
              <div key={product._id} className="deal-of-the-day-card">
                <Link to={`/single-product/${product._id}`} className="deal-card-link">
                  <div className="card-image-wrapper">
                    {hasDiscount && (
                      <span className="deal-card-badge">{discountPercent}% OFF</span>
                    )}
                    <img
                      src={primaryImage}
                      alt={product.productName}
                      className="card-image"
                      loading="lazy"
                    />
                  </div>
                  <div className="card-details">
                    <h4 className="deal-product-title" title={product.productName}>
                      {product.productName}
                    </h4>
                    <div className="deal-price-row">
                      <span className="real-price">₹{offerPrice.toLocaleString("en-IN")}</span>
                      {hasDiscount && (
                        <del className="deal-mrp-price">₹{mrp.toLocaleString("en-IN")}</del>
                      )}
                    </div>
                  </div>
                </Link>
              </div>
            );
          })}
        </Slider>
      </div>
    </div>
  );
};

export default DealOfTheDay;
