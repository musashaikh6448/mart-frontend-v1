import React, { useEffect, useRef, useState } from "react";
import Slider from "react-slick";
import "slick-carousel/slick/slick.css";
import "slick-carousel/slick/slick-theme.css";
import "../Assets/Styles/Banner.css";
import dates from "../Assets/Images/Black and Green Minimalist Premium Dates Ramadhan Special Offer Banner.png";
import datesMobile from "../Assets/Images/Our premium dates are super tasty and top-notch quality..png";
import perfume from "../Assets/Images/Discover our Lattafa perfumes..png";
import perfumeMobile from "../Assets/Images/Brown Elegant Eau de Parfum Instagram Post .png";
import clothes from "../Assets/Images/Beige Aesthetic New Arrival Fashion Banner Landscape.png";
import clothesMobile from "../Assets/Images/New fashion collection promotion Instagram Post.png";
import watch from "../Assets/Images/festive_season_banner.png";
import watchMobile from "../Assets/Images/WhatsApp Image 2024-02-28 at 12.14.45_589a89d9.jpg";
import { Link } from "react-router-dom";
import { FaChevronLeft, FaChevronRight } from "react-icons/fa";

const BANNER_SLIDES = [
  { to: "/category/DATES", desktop: dates, mobile: datesMobile, alt: "Dates collection" },
  { to: "/category/PERFUMES", desktop: perfume, mobile: perfumeMobile, alt: "Perfumes collection" },
  { to: "/category/CLOTHES", desktop: clothes, mobile: clothesMobile, alt: "Clothing collection" },
  { to: "/category/WATCHES", desktop: watch, mobile: watchMobile, alt: "Watches collection" },
];

const Banner = () => {
  const sliderRef = useRef(null);
  const [isMobile, setIsMobile] = useState(() => window.innerWidth <= 768);

  useEffect(() => {
    const handleResize = () => setIsMobile(window.innerWidth <= 768);
    window.addEventListener("resize", handleResize);
    return () => window.removeEventListener("resize", handleResize);
  }, []);

  const settings = {
    dots: true,
    infinite: true,
    speed: 650,
    cssEase: "cubic-bezier(0.22, 1, 0.36, 1)",
    slidesToShow: 1,
    slidesToScroll: 1,
    autoplay: true,
    autoplaySpeed: 4000,
    pauseOnHover: true,
    swipeToSlide: true,
    touchThreshold: 12,
    arrows: false,
  };

  return (
    <section className="banner-container" aria-label="Featured collections">
      <div className="banner-slider-shell">
        <button
          type="button"
          className="banner-arrow-btn prev"
          onClick={() => sliderRef.current?.slickPrev()}
          aria-label="Previous banner"
        >
          <FaChevronLeft />
        </button>

        <Slider ref={sliderRef} {...settings}>
          {BANNER_SLIDES.map((slide) => (
            <div key={slide.to}>
              <Link to={slide.to} className="banner-slide-mobile">
                <img
                  src={isMobile ? slide.mobile : slide.desktop}
                  alt={slide.alt}
                  className="banner-slide-image-mobile"
                />
              </Link>
            </div>
          ))}
        </Slider>

        <button
          type="button"
          className="banner-arrow-btn next"
          onClick={() => sliderRef.current?.slickNext()}
          aria-label="Next banner"
        >
          <FaChevronRight />
        </button>
      </div>
    </section>
  );
};

export default Banner;
