import React, { useCallback, useContext, useEffect, useMemo, useRef, useState } from "react";
import { Link, useLocation, useNavigate } from "react-router-dom";
import ReactDOMServer from "react-dom/server";
import Swal from "sweetalert2";
import {
  FaBars,
  FaChevronLeft,
  FaChevronRight,
  FaFacebookSquare,
  FaHeart,
  FaHome,
  FaInstagram,
  FaMicrophone,
  FaSearch,
  FaShoppingCart,
  FaSignOutAlt,
  FaThLarge,
  FaUser,
} from "react-icons/fa";
import { FaMicrophoneLines } from "react-icons/fa6";
import { IoCloseSharp } from "react-icons/io5";
import { IoMdCloseCircle } from "react-icons/io";
import "../App.css";
import "../Assets/Styles/StorefrontHeader.css";
import logo from "../Assets/Images/TekiskyMartNewLogo-removebg-preview.png";
import { Context } from "./Context";
import { Base_Url, getAllProductAPI } from "./Apis";
import { formatCategoryTitle } from "../Pages/mainProductUtils";

const SEARCH_HIDDEN_ROUTES = new Set([
  "/pre-orders-page",
  "/customer-support",
  "/saleWithUs",
  "/pre-order",
  "/payment-step",
  "/sp-payment-step",
  "/add-product",
  "/add-Product",
  "/seller-orders",
  "/users",
  "/create-user",
  "/products-list",
  "/all-orders",
  "/shopping-cart",
  "/welcome",
  "/customers",
  "/excel-uploader",
  "/enquiry-table",
]);

const speechToText = () =>
  new Promise((resolve, reject) => {
    const Recognition =
      window.SpeechRecognition || window.webkitSpeechRecognition;
    if (!Recognition) {
      reject(new Error("Speech recognition is not supported in this browser."));
      return;
    }
    const recognition = new Recognition();
    recognition.lang = "en-US";
    recognition.onresult = (event) => {
      resolve(event.results[0][0].transcript);
    };
    recognition.onerror = (error) => reject(error);
    recognition.start();
  });

const Header = ({ onOpenLoginModal }) => {
  const navigate = useNavigate();
  const location = useLocation();
  const token = localStorage.getItem("token");
  const customerToken = localStorage.getItem("customerToken");
  const userRole = localStorage.getItem("userRole");
  const currentPath = location.pathname;

  const {
    cartItems,
    products: catalogProducts,
    categories: contextCategories,
    wishlistCount = 0,
  } = useContext(Context);
  const [isMobileMenuOpen, setIsMobileMenuOpen] = useState(false);
  const [searchQuery, setSearchQuery] = useState("");
  const [searchResults, setSearchResults] = useState([]);
  const [isLoading, setIsLoading] = useState(false);
  const [canScrollNavLeft, setCanScrollNavLeft] = useState(false);
  const [canScrollNavRight, setCanScrollNavRight] = useState(false);

  const navTrackRef = useRef(null);
  const searchRef = useRef(null);
  const searchTimerRef = useRef(null);

  const categories = useMemo(() => {
    if (Array.isArray(contextCategories) && contextCategories.length > 0) {
      return contextCategories;
    }
    return Array.from(
      new Set(
        (Array.isArray(catalogProducts) ? catalogProducts : [])
          .map((product) => product?.productCategory)
          .filter((cat) => cat && cat !== "undefined" && cat !== "null")
      )
    );
  }, [contextCategories, catalogProducts]);

  useEffect(() => {
    return () => {
      if (searchTimerRef.current) clearTimeout(searchTimerRef.current);
    };
  }, []);

  useEffect(() => {
    setIsMobileMenuOpen(false);
  }, [location.pathname]);

  useEffect(() => {
    const handleOutsideSearch = (e) => {
      if (searchRef.current && !searchRef.current.contains(e.target)) {
        setSearchResults([]);
      }
    };
    document.addEventListener("mousedown", handleOutsideSearch);
    return () => document.removeEventListener("mousedown", handleOutsideSearch);
  }, []);

  const handleSearchChange = (event) => {
    const newSearchQuery = event.target.value;
    setSearchQuery(newSearchQuery);

    if (searchTimerRef.current) {
      clearTimeout(searchTimerRef.current);
    }

    if (!newSearchQuery.trim()) {
      setSearchResults([]);
      setIsLoading(false);
      return;
    }

    const q = newSearchQuery.trim().toLowerCase();

    if (Array.isArray(catalogProducts) && catalogProducts.length > 0) {
      const matchingProducts = catalogProducts.filter(
        (product) =>
          (product.productName &&
            product.productName.toLowerCase().includes(q)) ||
          (product.productCategory &&
            product.productCategory.toLowerCase().includes(q)) ||
          (product.productBrand &&
            product.productBrand.toLowerCase().includes(q)) ||
          (product.productType &&
            product.productType.toLowerCase().includes(q))
      );
      setSearchResults(matchingProducts.slice(0, 12));
      setIsLoading(false);
      return;
    }

    setIsLoading(true);
    searchTimerRef.current = setTimeout(async () => {
      try {
        const response = await fetch(
          `${Base_Url}${getAllProductAPI}?view=catalog&search=${encodeURIComponent(
            newSearchQuery.trim()
          )}`
        );
        const data = await response.json();

        if (data?.success && Array.isArray(data.products)) {
          setSearchResults(data.products.slice(0, 12));
        } else {
          setSearchResults([]);
        }
      } catch (error) {
        console.error("Error fetching search results:", error);
        setSearchResults([]);
      } finally {
        setIsLoading(false);
      }
    }, 250);
  };

  const handleMicClick = async () => {
    try {
      const micIconHtml = ReactDOMServer.renderToString(
        <div className="mic-icon-Container">
          <FaMicrophone className="mic-icon" />
        </div>
      );

      const micAlert = Swal.fire({
        title: "Speak to search",
        html: micIconHtml,
        showCancelButton: true,
        showConfirmButton: false,
        allowOutsideClick: false,
        allowEscapeKey: true,
      });

      const spokenText = await speechToText();
      micAlert.close();
      setSearchQuery(spokenText);
      handleSearchChange({ target: { value: spokenText } });
    } catch (error) {
      console.error("Error during speech recognition:", error);
    }
  };

  const clearSearch = () => {
    setSearchResults([]);
    setSearchQuery("");
  };

  const handleSuggestionClick = (productId) => {
    clearSearch();
    navigate(`/single-product/${productId}`);
  };

  const handleLogOut = () => {
    localStorage.removeItem("userRole");
    localStorage.removeItem("mobileNumber");
    localStorage.removeItem("token");
    setIsMobileMenuOpen(false);
    navigate("/");
  };

  const handleCustomerLogout = () => {
    localStorage.removeItem("customerToken");
    localStorage.removeItem("customerUser");
    localStorage.removeItem("mobileNumber");
    setIsMobileMenuOpen(false);
    navigate("/");
  };

  const updateNavScrollState = useCallback(() => {
    const el = navTrackRef.current;
    if (!el) return;
    setCanScrollNavLeft(el.scrollLeft > 4);
    setCanScrollNavRight(el.scrollLeft + el.clientWidth < el.scrollWidth - 4);
  }, []);

  useEffect(() => {
    updateNavScrollState();
    window.addEventListener("resize", updateNavScrollState);
    return () => window.removeEventListener("resize", updateNavScrollState);
  }, [categories, updateNavScrollState]);

  const handleNavScroll = (direction) => {
    if (!navTrackRef.current) return;
    navTrackRef.current.scrollBy({
      left: direction * 320,
      behavior: "smooth",
    });
  };

  const isCategoryActive = (cat) => {
    if (!currentPath.startsWith("/category/")) return false;
    const currentCat = decodeURIComponent(
      currentPath.replace("/category/", "")
    );
    return currentCat.trim().toLowerCase() === String(cat).trim().toLowerCase();
  };

  const handleAccountAction = () => {
    if (token) {
      navigate("/products-list");
      return;
    }
    if (customerToken) {
      navigate("/my-account");
      return;
    }
    if (onOpenLoginModal) {
      onOpenLoginModal();
    } else {
      navigate("/user-login");
    }
  };

  const homeRoute = userRole === "seller" ? "/welcome" : "/";
  const hideSearch = SEARCH_HIDDEN_ROUTES.has(currentPath);

  return (
    <header className="tm-header">
      {/* Top Info Strip */}
      <div className="tm-topbar">
        <div className="tm-topbar-inner">
          <div className="tm-topbar-socials">
            <a
              href="https://www.instagram.com/tekiskymart/?hl=en"
              target="_blank"
              rel="noreferrer"
              className="tm-topbar-social-link"
              aria-label="Instagram"
            >
              <FaInstagram />
            </a>
            <a
              href="https://www.facebook.com/profile.php?id=61555941436344"
              target="_blank"
              rel="noreferrer"
              className="tm-topbar-social-link"
              aria-label="Facebook"
            >
              <FaFacebookSquare />
            </a>
          </div>
          <span className="tm-topbar-notice">
            Delivery Across Nanded · Same-Day Dispatch
          </span>
        </div>
      </div>

      {/* Main Header */}
      <div className="tm-header-main">
        <div className="tm-header-main-inner">
          <div className="tm-header-left">
            <button
              type="button"
              className="tm-mobile-menu-trigger"
              onClick={() => setIsMobileMenuOpen(true)}
              aria-label="Open menu"
            >
              <FaBars />
            </button>

            <Link to={homeRoute} className="tm-brand-link">
              <img src={logo} alt="Tekisky Mart" className="tm-brand-logo" />
            </Link>
          </div>

          {!hideSearch && (
            <div className="tm-search-wrapper" ref={searchRef}>
              <form
                className="tm-search-box"
                onSubmit={(e) => {
                  e.preventDefault();
                  if (searchResults.length > 0 && searchResults[0]?._id) {
                    handleSuggestionClick(searchResults[0]._id);
                  } else if (searchQuery.trim()) {
                    handleSearchChange({ target: { value: searchQuery } });
                  }
                }}
              >
                <input
                  type="search"
                  name="search"
                  className="tm-search-input"
                  placeholder="Search products, brands..."
                  value={searchQuery}
                  onChange={handleSearchChange}
                  aria-label="Search products"
                />
                {searchQuery.trim() !== "" && (
                  <button
                    type="button"
                    className="tm-search-clear-btn"
                    onClick={clearSearch}
                    aria-label="Clear search"
                  >
                    <IoMdCloseCircle />
                  </button>
                )}
                <button
                  type="button"
                  className="tm-search-mic-btn"
                  onClick={handleMicClick}
                  title="Voice search"
                  aria-label="Voice search"
                >
                  <FaMicrophoneLines />
                </button>
                <button
                  type="submit"
                  className="tm-search-submit-btn"
                  title="Search"
                  aria-label="Submit search"
                >
                  <FaSearch />
                </button>
              </form>

              {(searchResults.length > 0 ||
                (!isLoading && searchQuery.trim() !== "")) && (
                <div className="tm-search-dropdown">
                  <div className="tm-search-dropdown-header">
                    <span>
                      {isLoading
                        ? "Searching..."
                        : `${searchResults.length} matching product(s)`}
                    </span>
                    <button
                      type="button"
                      className="tm-search-close-btn"
                      onClick={clearSearch}
                      aria-label="Close search results"
                    >
                      <IoMdCloseCircle />
                    </button>
                  </div>

                  {searchResults.length > 0 ? (
                    searchResults.map((product) => (
                      <div
                        key={product._id || product.productId}
                        className="tm-search-result-row"
                        onClick={() => handleSuggestionClick(product._id)}
                      >
                        <img
                          src={product.imageURL?.[0]}
                          alt={product.productName}
                          className="tm-search-result-img"
                        />
                        <div className="tm-search-result-meta">
                          <span className="tm-search-result-name">
                            {product.productName}
                          </span>
                          <span className="tm-search-result-price">
                            ₹{Number(product.offerPrice || 0).toLocaleString("en-IN")}
                          </span>
                        </div>
                      </div>
                    ))
                  ) : (
                    !isLoading && (
                      <div className="tm-search-empty">
                        No matching products found for "{searchQuery}"
                      </div>
                    )
                  )}
                </div>
              )}
            </div>
          )}

          <div className="tm-header-actions">
            <button
              type="button"
              className="tm-header-action-btn"
              onClick={handleAccountAction}
              title={
                token
                  ? "Admin Panel"
                  : customerToken
                  ? "My Account"
                  : "Login / Sign up"
              }
            >
              <FaUser className="tm-header-action-icon" />
              <span className="tm-header-action-label">
                {token ? "Dashboard" : customerToken ? "Account" : "Login"}
              </span>
            </button>

            {wishlistCount > 0 && (
              <button
                type="button"
                className={`tm-header-action-btn tm-wishlist-action-btn ${
                  currentPath === "/wishlist" ? "active" : ""
                }`}
                onClick={() => navigate("/wishlist")}
                title="My Wishlist"
                aria-label={`Wishlist (${wishlistCount})`}
              >
                <FaHeart className="tm-header-action-icon tm-wishlist-heart-icon" />
                <span className="tm-header-action-label">Wishlist</span>
                <span className="tm-wishlist-badge">{wishlistCount}</span>
              </button>
            )}

            <button
              type="button"
              className="tm-header-action-btn"
              onClick={() => navigate("/shopping-cart")}
              title="Shopping Cart"
            >
              <FaShoppingCart className="tm-header-action-icon" />
              <span className="tm-header-action-label">Cart</span>
              <span className="tm-cart-badge">
                {cartItems ? cartItems.length : 0}
              </span>
            </button>

            {(token || customerToken) && (
              <button
                type="button"
                className="tm-header-action-btn tm-logout-btn"
                onClick={token ? handleLogOut : handleCustomerLogout}
                title="Logout"
              >
                <FaSignOutAlt className="tm-header-action-icon" />
                <span className="tm-header-action-label">Logout</span>
              </button>
            )}
          </div>
        </div>
      </div>

      {/* Desktop Navigation Tabs */}
      <nav className="tm-desktop-nav" aria-label="Main navigation">
        <div className="tm-desktop-nav-inner">
          {!token && (canScrollNavLeft || canScrollNavRight) && (
            <button
              type="button"
              className="tm-nav-scroll-btn"
              onClick={() => handleNavScroll(-1)}
              disabled={!canScrollNavLeft}
              aria-label="Scroll categories left"
            >
              <FaChevronLeft />
            </button>
          )}

          <ul
            className="tm-nav-tabs-track"
            ref={navTrackRef}
            onScroll={updateNavScrollState}
          >
            {!token && (
              <>
                <li className="tm-nav-tab-item">
                  <Link
                    to="/"
                    className={`tm-nav-tab-link ${
                      currentPath === "/" ? "active" : ""
                    }`}
                  >
                    Home
                  </Link>
                </li>
                {categories.map((category) => (
                  <li className="tm-nav-tab-item" key={category}>
                    <Link
                      to={`/category/${encodeURIComponent(category)}`}
                      className={`tm-nav-tab-link ${
                        isCategoryActive(category) ? "active" : ""
                      }`}
                    >
                      {formatCategoryTitle(category)}
                    </Link>
                  </li>
                ))}
                <li className="tm-nav-tab-item">
                  <Link
                    to="/pre-order"
                    className={`tm-nav-tab-link ${
                      currentPath === "/pre-order" ? "active" : ""
                    }`}
                  >
                    Pre-Order
                  </Link>
                </li>
                <li className="tm-nav-tab-item">
                  <Link
                    to="/saleWithUs"
                    className={`tm-nav-tab-link ${
                      currentPath === "/saleWithUs" ? "active" : ""
                    }`}
                  >
                    Sell With Us
                  </Link>
                </li>
                <li className="tm-nav-tab-item">
                  <Link
                    to="/customer-support"
                    className={`tm-nav-tab-link ${
                      currentPath === "/customer-support" ? "active" : ""
                    }`}
                  >
                    Support
                  </Link>
                </li>
                <li className="tm-nav-tab-item">
                  <Link
                    to="/return-refund-policy"
                    className={`tm-nav-tab-link ${
                      currentPath === "/return-refund-policy" ? "active" : ""
                    }`}
                  >
                    Return Policy
                  </Link>
                </li>
                {customerToken && (
                  <li className="tm-nav-tab-item">
                    <Link
                      to="/my-account"
                      className={`tm-nav-tab-link ${
                        currentPath === "/my-account" ? "active" : ""
                      }`}
                    >
                      My Account
                    </Link>
                  </li>
                )}
              </>
            )}

            {userRole === "superadmin" && (
              <>
                <li className="tm-nav-tab-item">
                  <Link
                    to="/"
                    className={`tm-nav-tab-link ${
                      currentPath === "/" ? "active" : ""
                    }`}
                  >
                    Home
                  </Link>
                </li>
                <li className="tm-nav-tab-item">
                  <Link
                    to="/all-orders"
                    className={`tm-nav-tab-link ${
                      currentPath === "/all-orders" ? "active" : ""
                    }`}
                  >
                    All Orders
                  </Link>
                </li>
                <li className="tm-nav-tab-item">
                  <Link
                    to="/products-list"
                    className={`tm-nav-tab-link ${
                      currentPath === "/products-list" ? "active" : ""
                    }`}
                  >
                    All Products
                  </Link>
                </li>
                <li className="tm-nav-tab-item">
                  <Link
                    to="/customers"
                    className={`tm-nav-tab-link ${
                      currentPath === "/customers" ? "active" : ""
                    }`}
                  >
                    Customers
                  </Link>
                </li>
                <li className="tm-nav-tab-item">
                  <Link
                    to="/users"
                    className={`tm-nav-tab-link ${
                      currentPath === "/users" ? "active" : ""
                    }`}
                  >
                    All Users
                  </Link>
                </li>
                <li className="tm-nav-tab-item">
                  <Link
                    to="/pre-orders-page"
                    className={`tm-nav-tab-link ${
                      currentPath === "/pre-orders-page" ? "active" : ""
                    }`}
                  >
                    Pre-Order Requests
                  </Link>
                </li>
                <li className="tm-nav-tab-item">
                  <Link
                    to="/enquiry-table"
                    className={`tm-nav-tab-link ${
                      currentPath === "/enquiry-table" ? "active" : ""
                    }`}
                  >
                    Sell With Us Requests
                  </Link>
                </li>
              </>
            )}

            {userRole === "seller" && (
              <>
                <li className="tm-nav-tab-item">
                  <Link
                    to="/welcome"
                    className={`tm-nav-tab-link ${
                      currentPath === "/welcome" ? "active" : ""
                    }`}
                  >
                    Dashboard
                  </Link>
                </li>
                <li className="tm-nav-tab-item">
                  <Link
                    to="/seller-orders"
                    className={`tm-nav-tab-link ${
                      currentPath === "/seller-orders" ? "active" : ""
                    }`}
                  >
                    All Orders
                  </Link>
                </li>
                <li className="tm-nav-tab-item">
                  <Link
                    to="/add-product"
                    className={`tm-nav-tab-link ${
                      currentPath === "/add-product" ? "active" : ""
                    }`}
                  >
                    Add Product
                  </Link>
                </li>
                <li className="tm-nav-tab-item">
                  <Link
                    to="/products-list"
                    className={`tm-nav-tab-link ${
                      currentPath === "/products-list" ? "active" : ""
                    }`}
                  >
                    All Products
                  </Link>
                </li>
              </>
            )}
          </ul>

          {!token && (canScrollNavLeft || canScrollNavRight) && (
            <button
              type="button"
              className="tm-nav-scroll-btn"
              onClick={() => handleNavScroll(1)}
              disabled={!canScrollNavRight}
              aria-label="Scroll categories right"
            >
              <FaChevronRight />
            </button>
          )}
        </div>
      </nav>

      {/* Mobile Bottom Navigation */}
      <nav className="tm-mobile-bottom-nav" aria-label="Mobile quick navigation">
        <button
          type="button"
          className={`tm-bottom-nav-item ${
            currentPath === homeRoute ? "active" : ""
          }`}
          onClick={() => navigate(homeRoute)}
        >
          <span className="tm-bottom-nav-icon-wrap">
            <FaHome />
          </span>
          <span>Home</span>
        </button>

        <button
          type="button"
          className={`tm-bottom-nav-item ${
            isMobileMenuOpen || currentPath.startsWith("/category/")
              ? "active"
              : ""
          }`}
          onClick={() => setIsMobileMenuOpen(true)}
        >
          <span className="tm-bottom-nav-icon-wrap">
            <FaThLarge />
          </span>
          <span>Categories</span>
        </button>

        <button
          type="button"
          className={`tm-bottom-nav-item ${
            currentPath === "/shopping-cart" ? "active" : ""
          }`}
          onClick={() => navigate("/shopping-cart")}
        >
          <span className="tm-bottom-nav-icon-wrap">
            <FaShoppingCart />
            <span className="tm-bottom-cart-count">
              {cartItems ? cartItems.length : 0}
            </span>
          </span>
          <span>Cart</span>
        </button>

        <button
          type="button"
          className={`tm-bottom-nav-item ${
            currentPath === "/my-account" || currentPath === "/products-list"
              ? "active"
              : ""
          }`}
          onClick={handleAccountAction}
        >
          <span className="tm-bottom-nav-icon-wrap">
            <FaUser />
          </span>
          <span>{token ? "Admin" : customerToken ? "Account" : "Login"}</span>
        </button>
      </nav>

      {/* Mobile Drawer Backdrop */}
      <div
        className={`tm-mobile-backdrop ${isMobileMenuOpen ? "active" : ""}`}
        onClick={() => setIsMobileMenuOpen(false)}
        aria-hidden="true"
      />

      {/* Mobile Slide-out Navigation Drawer */}
      <aside
        className={`tm-mobile-drawer ${isMobileMenuOpen ? "active" : ""}`}
        aria-label="Mobile menu"
      >
        <div className="tm-drawer-header">
          <h2 className="tm-drawer-title">Menu</h2>
          <button
            type="button"
            className="tm-drawer-close-btn"
            onClick={() => setIsMobileMenuOpen(false)}
            aria-label="Close menu"
          >
            <IoCloseSharp />
          </button>
        </div>

        <div className="tm-drawer-scroll-body">
          {!token && (
            <>
              <div className="tm-drawer-section-label">Shop by Category</div>
              <ul className="tm-drawer-list">
                <li>
                  <Link
                    to="/"
                    className={`tm-drawer-link ${
                      currentPath === "/" ? "active" : ""
                    }`}
                    onClick={() => setIsMobileMenuOpen(false)}
                  >
                    Home
                  </Link>
                </li>
                {categories.map((category) => (
                  <li key={category}>
                    <Link
                      to={`/category/${encodeURIComponent(category)}`}
                      className={`tm-drawer-link ${
                        isCategoryActive(category) ? "active" : ""
                      }`}
                      onClick={() => setIsMobileMenuOpen(false)}
                    >
                      <span>{formatCategoryTitle(category)}</span>
                      <FaChevronRight style={{ fontSize: "11px", color: "#94a3b8" }} />
                    </Link>
                  </li>
                ))}
              </ul>

              <div className="tm-drawer-section-label">Services</div>
              <ul className="tm-drawer-list">
                {(wishlistCount > 0 || customerToken) && (
                  <li>
                    <Link
                      to="/wishlist"
                      className={`tm-drawer-link ${
                        currentPath === "/wishlist" ? "active" : ""
                      }`}
                      onClick={() => setIsMobileMenuOpen(false)}
                    >
                      <span>My Wishlist</span>
                      {wishlistCount > 0 && (
                        <span className="tm-wishlist-badge">{wishlistCount}</span>
                      )}
                    </Link>
                  </li>
                )}
                <li>
                  <Link
                    to="/pre-order"
                    className="tm-drawer-link"
                    onClick={() => setIsMobileMenuOpen(false)}
                  >
                    Pre-Orders
                  </Link>
                </li>
                <li>
                  <Link
                    to="/saleWithUs"
                    className="tm-drawer-link"
                    onClick={() => setIsMobileMenuOpen(false)}
                  >
                    Sell With Us
                  </Link>
                </li>
                <li>
                  <Link
                    to="/customer-support"
                    className="tm-drawer-link"
                    onClick={() => setIsMobileMenuOpen(false)}
                  >
                    Customer Support
                  </Link>
                </li>
                <li>
                  <Link
                    to="/return-refund-policy"
                    className="tm-drawer-link"
                    onClick={() => setIsMobileMenuOpen(false)}
                  >
                    Return &amp; Refund Policy
                  </Link>
                </li>
              </ul>
            </>
          )}

          {userRole === "superadmin" && (
            <>
              <div className="tm-drawer-section-label">Admin Menu</div>
              <ul className="tm-drawer-list">
                <li>
                  <Link to="/all-orders" className="tm-drawer-link" onClick={() => setIsMobileMenuOpen(false)}>
                    All Orders
                  </Link>
                </li>
                <li>
                  <Link to="/products-list" className="tm-drawer-link" onClick={() => setIsMobileMenuOpen(false)}>
                    All Products
                  </Link>
                </li>
                <li>
                  <Link to="/add-product" className="tm-drawer-link" onClick={() => setIsMobileMenuOpen(false)}>
                    Add Product
                  </Link>
                </li>
                <li>
                  <Link to="/customers" className="tm-drawer-link" onClick={() => setIsMobileMenuOpen(false)}>
                    Customers
                  </Link>
                </li>
                <li>
                  <Link to="/users" className="tm-drawer-link" onClick={() => setIsMobileMenuOpen(false)}>
                    All Users
                  </Link>
                </li>
                <li>
                  <Link to="/pre-orders-page" className="tm-drawer-link" onClick={() => setIsMobileMenuOpen(false)}>
                    Pre-Order Requests
                  </Link>
                </li>
                <li>
                  <Link to="/enquiry-table" className="tm-drawer-link" onClick={() => setIsMobileMenuOpen(false)}>
                    Sell With Us Requests
                  </Link>
                </li>
              </ul>
            </>
          )}

          {userRole === "seller" && (
            <>
              <div className="tm-drawer-section-label">Seller Menu</div>
              <ul className="tm-drawer-list">
                <li>
                  <Link to="/seller-orders" className="tm-drawer-link" onClick={() => setIsMobileMenuOpen(false)}>
                    All Orders
                  </Link>
                </li>
                <li>
                  <Link to="/add-product" className="tm-drawer-link" onClick={() => setIsMobileMenuOpen(false)}>
                    Add Product
                  </Link>
                </li>
                <li>
                  <Link to="/products-list" className="tm-drawer-link" onClick={() => setIsMobileMenuOpen(false)}>
                    All Products
                  </Link>
                </li>
              </ul>
            </>
          )}

          <div className="tm-drawer-section-label">Account</div>
          <ul className="tm-drawer-list">
            {token ? (
              <li>
                <button
                  type="button"
                  className="tm-drawer-link tm-drawer-link-danger"
                  onClick={handleLogOut}
                >
                  Logout Admin
                </button>
              </li>
            ) : customerToken ? (
              <>
                <li>
                  <Link
                    to="/my-account"
                    className="tm-drawer-link"
                    onClick={() => setIsMobileMenuOpen(false)}
                  >
                    My Account
                  </Link>
                </li>
                <li>
                  <button
                    type="button"
                    className="tm-drawer-link tm-drawer-link-danger"
                    onClick={handleCustomerLogout}
                  >
                    Logout
                  </button>
                </li>
              </>
            ) : (
              <>
                <li>
                  <Link
                    to="/user-login"
                    className="tm-drawer-link"
                    onClick={() => setIsMobileMenuOpen(false)}
                  >
                    Customer Login / Sign Up
                  </Link>
                </li>
                <li>
                  <Link
                    to="/login"
                    className="tm-drawer-link tm-drawer-link-subtle"
                    onClick={() => setIsMobileMenuOpen(false)}
                  >
                    Admin / Seller Portal
                  </Link>
                </li>
              </>
            )}
          </ul>
        </div>
      </aside>
    </header>
  );
};

export default Header;
