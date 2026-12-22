import React from "react";
import { useLocation, useNavigate } from "react-router-dom";
import { FaArrowLeft } from "react-icons/fa";

const HIDDEN_BACK_ROUTES = new Set(["/", "/welcome"]);

const BackButton = () => {
  const navigate = useNavigate();
  const location = useLocation();

  if (HIDDEN_BACK_ROUTES.has(location.pathname)) {
    return null;
  }

  const handleGoBack = (e) => {
    if (e) {
      e.preventDefault();
      e.stopPropagation();
    }
    if (
      (window.history.state && window.history.state.idx > 0) ||
      location.key !== "default"
    ) {
      navigate(-1);
    } else {
      navigate("/");
    }
  };

  return (
    <div className="global-back-bar">
      <button
        type="button"
        className="back-nav-btn"
        onClick={handleGoBack}
        aria-label="Go back to previous page"
      >
        <FaArrowLeft className="back-nav-icon" />
        <span>Back</span>
      </button>
    </div>
  );
};

export default BackButton;
