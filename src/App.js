import React, { useContext, useEffect, useState } from "react";
import { Route, Routes, useLocation, useNavigate } from "react-router-dom";
import "./App.css";
import MyFooter from "./common/Footer";
import Header from "./common/Header";
import Home from "./Pages/Home";
import ShoppingCart from "./Pages/Cart";
import SingleProduct from "./Pages/SingleProduct";
import PaymentStep from "./Pages/PaymentSteps";
import AddProductForm from "./Pages/AddProductForm";
import Login from "./Pages/Login";
import CreateUser from "./Pages/CreateUser";
import SpPaymentStep from "./Pages/SpPaymentStep";
import CategoryPage from "./common/CategoryPage";
import { Context } from "./common/Context";
import AllOrders from "./Pages/AllOrders";
import Users from "./Pages/User";
import SellerAllOrders from "./Pages/SellerAllOrders";
import ProductList from "./Pages/ProductList";
import PreOrder from "./Pages/PreOrder";
import SaleWithUs from "./Pages/SaleWithUs";
import Enquiry from "./Pages/Enquiry";
import PreOrdersPage from "./Pages/PreOrdersPage";
import EnquiryTable from "./Pages/EnquiryTable";
import WelcomePage from "./Pages/WelcomePage";
import OrderBill from "./Pages/OrderBill";
import ExcelUploader from "./Pages/ExcelUploader";
import Customers from "./Pages/Customers";
import ScrollToTopButton from "./common/ScrollToTopButton";
import BackButton from "./common/BackButton";
import UserLogin from "./Pages/UserLogin";
import MyAccount from "./Pages/MyAccount";
import ReturnRefundPolicy from "./Pages/ReturnRefundPolicy";
import WishlistPage from "./Pages/WishlistPage";
import UserLoginModal from "./common/UserLoginModal";

function App() {
  const navigate = useNavigate();
  const { singleItems } = useContext(Context);
  const [isAuthModalOpen, setIsAuthModalOpen] = useState(false);

  // Get userRole from localStorage
  const userRole = localStorage.getItem("userRole");

  const location = useLocation();

  useEffect(() => {
    if (
      singleItems &&
      Object.keys(singleItems).length === 0 &&
      (location.pathname.includes("/single-product/:id") ||
        location.pathname === "/sp-payment-step")
    ) {
      navigate("/");
    }
  }, [singleItems, location.pathname, navigate]);

  // Initial visitor popup check: display login popup only for unauthenticated, first-time visitors
  useEffect(() => {
    const isCustomerLoggedIn = Boolean(
      localStorage.getItem("customerToken") || localStorage.getItem("customerUser")
    );
    const isAdminOrSeller = Boolean(
      localStorage.getItem("token") || localStorage.getItem("userRole")
    );
    const hasSkippedGuest =
      sessionStorage.getItem("guestSkipped") === "true" ||
      localStorage.getItem("guestSkipped") === "true";

    // If user is already logged in, admin, or previously skipped, never open popup
    if (isCustomerLoggedIn || isAdminOrSeller || hasSkippedGuest) {
      setIsAuthModalOpen(false);
      return;
    }

    if (
      location.pathname !== "/user-login" &&
      location.pathname !== "/login"
    ) {
      setIsAuthModalOpen(true);
    }
  }, [location.pathname]);

  // Check if the current location is a login route
  const hideHeaderFooter =
    location.pathname === "/login" || location.pathname === "/user-login";

  const hideFooter = location.pathname.includes("/order-bill/");

  return (
    <div className="App">
      {!hideHeaderFooter && <Header onOpenLoginModal={() => setIsAuthModalOpen(true)} />}
      
      {/* Login Popup for initial launch & guest users */}
      <UserLoginModal
        isOpen={isAuthModalOpen}
        onClose={() => setIsAuthModalOpen(false)}
        onSuccess={() => setIsAuthModalOpen(false)}
      />

      <BackButton />

      <Routes>
        <Route path="/login" element={<Login />} />
        <Route path="/user-login" element={<UserLogin />} />
        <Route path="/my-account" element={<MyAccount />} />
        <Route path="/wishlist" element={<WishlistPage />} />
        <Route path="/return-refund-policy" element={<ReturnRefundPolicy />} />
        {userRole === "superadmin" && (
          <>
            <Route path="/create-user" element={<CreateUser />} />
            <Route path="/users" element={<Users />} />
            <Route path="/all-orders" element={<AllOrders />} />
            <Route path="/welcome" element={<WelcomePage />} />
            <Route path="/add-product" element={<AddProductForm />} />
            <Route path="/products-list" element={<ProductList />} />
            <Route path="/pre-orders-page" element={<PreOrdersPage />} />
            <Route path="/enquiry-table" element={<EnquiryTable />} />
            <Route path="/shopping-cart" element={<ShoppingCart />} />
            <Route path=" " element={<OrderBill />} />
            <Route path="/customers" element={<Customers />} />
            <Route path="/excel-uploader" element={<ExcelUploader />} />
          </>
        )}

        {userRole === "seller" && (
          <>
            <Route path="/add-product" element={<AddProductForm />} />
            <Route path="/welcome" element={<WelcomePage />} />
            <Route path="/seller-orders" element={<SellerAllOrders />} />
            <Route path="/products-list" element={<ProductList />} />
            <Route path="/order-bill/:id" element={<OrderBill />} />
          </>
        )}

        {userRole !== "seller" && (
          <>
            <Route path="/" element={<Home />} />
            <Route path="/pre-order" element={<PreOrder />} />
            <Route path="/shopping-cart" element={<ShoppingCart />} />
            <Route path="/single-product/:id" element={<SingleProduct />} />
            <Route path="/payment-step" element={<PaymentStep />} />
            <Route path="/sp-payment-step" element={<SpPaymentStep />} />
            <Route path="/category/:category" element={<CategoryPage />} />
            <Route path="/saleWithUs" element={<SaleWithUs />} />
            <Route path="/customer-support" element={<Enquiry />} />
            <Route path="/order-bill/:id" element={<OrderBill />} />
          </>
        )}
      </Routes>
      {!hideFooter && !hideHeaderFooter && <MyFooter />}
      <ScrollToTopButton />
    </div>
  );
}

export default App;
