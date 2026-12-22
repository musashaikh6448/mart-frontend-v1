import React, { useState, useEffect } from "react";
import { FaArrowUp } from "react-icons/fa";
import "../Assets/Styles/ScrollToTopButton.css";

const ScrollToTopButton = () => {
  const [isVisible, setIsVisible] = useState(false);

  useEffect(() => {
    const toggleVisibility = () => {
      setIsVisible(window.scrollY > 180);
    };

    window.addEventListener("scroll", toggleVisibility, { passive: true });
    return () => window.removeEventListener("scroll", toggleVisibility);
  }, []);

  const scrollToTop = () => {
    window.scrollTo({
      top: 0,
      behavior: "smooth",
    });
  };

  if (!isVisible) return null;

  return (
    <button
      type="button"
      className="scroll-to-top show"
      onClick={scrollToTop}
      aria-label="Scroll back to top"
      title="Back to top"
    >
      <FaArrowUp className="scroll-to-top-icon" />
    </button>
  );
};

export default ScrollToTopButton;
