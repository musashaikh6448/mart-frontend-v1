import React, { useEffect } from "react";
import Banner from "../common/Banner";
import ProductMain from "../Pages/MainProduct";
import "../App.css";
import DealOfTheDay from "../common/DealOfTheDay";
import { useLocation, useParams } from "react-router-dom";
import CategoryContent from "../common/CategoryContent";
import { FaCheckCircle, FaShieldAlt, FaTag, FaTruck } from "react-icons/fa";

const SERVICE_HIGHLIGHTS = [
  {
    icon: FaTruck,
    title: "24-Hour Delivery",
    subtitle: "Fast dispatch in Nanded",
  },
  {
    icon: FaShieldAlt,
    title: "Easy Returns",
    subtitle: "Simple return support",
  },
  {
    icon: FaCheckCircle,
    title: "Verified Quality",
    subtitle: "Checked before shipping",
  },
  {
    icon: FaTag,
    title: "Best Prices",
    subtitle: "Everyday wholesale rates",
  },
];

const Home = () => {
  const { id } = useParams();
  const location = useLocation();

  useEffect(() => {
    window.scrollTo(0, 0);
  }, [location.pathname, id]);

  return (
    <main className="home-page-shell">
      <section className="store-highlights-wrapper" aria-label="Service highlights">
        <div className="store-highlights-bar">
          {SERVICE_HIGHLIGHTS.map((item) => {
            const IconComponent = item.icon;
            return (
              <div className="store-highlight-item" key={item.title}>
                <span className="store-highlight-icon-box" aria-hidden="true">
                  <IconComponent className="store-highlight-icon" />
                </span>
                <div className="store-highlight-copy">
                  <span className="store-highlight-title">{item.title}</span>
                  <span className="store-highlight-sub">{item.subtitle}</span>
                </div>
              </div>
            );
          })}
        </div>
      </section>

      <div className="home-sections-stack">
        <CategoryContent />
        <Banner />
        <DealOfTheDay />
        <ProductMain />
      </div>
    </main>
  );
};

export default Home;
