import React, { useState, useEffect } from "react";
import { useNavigate, useLocation, Link } from "react-router-dom";
import axios from "axios";
import Swal from "sweetalert2";
import {
  Base_Url,
  customerSendOtpAPI,
  customerVerifyOtpAPI,
  customerCartMergeAPI,
} from "../common/Apis";
import logo from "../Assets/Images/TekiskyMartNewLogo-removebg-preview.png";
import "../Assets/Styles/UserLogin.css";

const UserLogin = () => {
  const navigate = useNavigate();
  const location = useLocation();

  // Search parameters for redirect
  const searchParams = new URLSearchParams(location.search);
  const redirectUrl = searchParams.get("redirect") || "/";

  // Check if opened for Buy Now or Checkout
  const isCheckoutLogin =
    redirectUrl.includes("payment-step") ||
    redirectUrl.includes("sp-payment-step") ||
    redirectUrl.includes("payment_step") ||
    redirectUrl.includes("checkout");

  // Form states
  const [mobileNumber, setMobileNumber] = useState("");
  const [otp, setOtp] = useState("");
  const [step, setStep] = useState(1); // 1 = Phone input, 2 = OTP verification

  // Timers & loading
  const [timer, setTimer] = useState(60);
  const [canResend, setCanResend] = useState(false);
  const [loading, setLoading] = useState(false);

  // If already logged in, redirect immediately
  useEffect(() => {
    const token = localStorage.getItem("customerToken");
    if (token) {
      navigate(redirectUrl);
    }
  }, [navigate, redirectUrl]);

  // OTP Countdown timer
  useEffect(() => {
    let interval = null;
    if (step === 2 && timer > 0) {
      interval = setInterval(() => {
        setTimer((prev) => prev - 1);
      }, 1000);
    } else if (timer === 0) {
      setCanResend(true);
      if (interval) clearInterval(interval);
    }
    return () => {
      if (interval) clearInterval(interval);
    };
  }, [step, timer]);

  // Skip button handler - enters guest mode and allows browsing
  const handleSkip = () => {
    sessionStorage.setItem("guestSkipped", "true");
    localStorage.setItem("guestSkipped", "true");
    navigate("/");
  };

  // Step 1: Send OTP
  const handleSendOtp = async (e) => {
    if (e) e.preventDefault();

    const cleanMobile = mobileNumber.replace(/\D/g, "");
    if (!cleanMobile || cleanMobile.length !== 10) {
      Swal.fire({
        icon: "warning",
        title: "Invalid Mobile Number",
        text: "Please enter a valid 10-digit mobile number.",
      });
      return;
    }

    setLoading(true);
    try {
      const response = await axios.post(`${Base_Url}${customerSendOtpAPI}`, {
        mobileNumber: cleanMobile,
      });

      if (response.data.success) {
        setStep(2);
        setOtp("");
        setTimer(60);
        setCanResend(false);
        Swal.fire({
          icon: "success",
          title: "OTP Sent!",
          text: `A 6-digit code has been sent to +91 ${cleanMobile}`,
          timer: 2000,
          showConfirmButton: false,
        });
      } else {
        Swal.fire({
          icon: "error",
          title: "Failed to Send OTP",
          text: response.data.error || "Could not send OTP. Please try again.",
        });
      }
    } catch (error) {
      console.error("Error sending customer OTP:", error);
      Swal.fire({
        icon: "error",
        title: "Request Error",
        text:
          error?.response?.data?.error ||
          "Network error while sending OTP. Please try again.",
      });
    } finally {
      setLoading(false);
    }
  };

  // Step 2: Verify OTP
  const handleVerifyOtp = async (e) => {
    if (e) e.preventDefault();

    const cleanOtp = otp.trim();
    if (!cleanOtp || cleanOtp.length !== 6) {
      Swal.fire({
        icon: "warning",
        title: "Invalid OTP",
        text: "Please enter the 6-digit OTP code.",
      });
      return;
    }

    setLoading(true);
    try {
      const cleanMobile = mobileNumber.replace(/\D/g, "");
      const response = await axios.post(`${Base_Url}${customerVerifyOtpAPI}`, {
        mobileNumber: cleanMobile,
        otp: cleanOtp,
      });

      if (response.data.success) {
        const { token, customer } = response.data;

        // Store customer authentication credentials
        localStorage.setItem("customerToken", token);
        localStorage.setItem("customerUser", JSON.stringify(customer));
        localStorage.setItem("mobileNumber", customer.mobileNumber);
        sessionStorage.setItem("guestSkipped", "true");

        // Sync / merge guest cart if any
        try {
          const storedGuestCart = localStorage.getItem("cartItems");
          if (storedGuestCart) {
            const parsedCart = JSON.parse(storedGuestCart);
            if (Array.isArray(parsedCart) && parsedCart.length > 0) {
              await axios.post(
                `${Base_Url}${customerCartMergeAPI}`,
                { items: parsedCart },
                { headers: { Authorization: `Bearer ${token}` } }
              );
            }
          }
        } catch (syncErr) {
          console.warn("Cart synchronization notice:", syncErr);
        }

        Swal.fire({
          icon: "success",
          title: "Login Successful",
          text: `Welcome back, ${customer.name || "Customer"}!`,
          timer: 1500,
          showConfirmButton: false,
        }).then(() => {
          // Ensure customer never gets redirected to admin routes
          const adminRoutes = [
            "/welcome",
            "/all-orders",
            "/users",
            "/customers",
            "/products-list",
            "/add-product",
            "/excel-uploader",
            "/enquiry-table",
            "/pre-orders-page",
            "/seller-orders",
            "/create-user",
          ];
          const isAdminRoute = adminRoutes.some((route) => redirectUrl.startsWith(route));
          const finalDest = isAdminRoute || redirectUrl === "/user-login" || !redirectUrl ? "/" : redirectUrl;
          navigate(finalDest);
        });
      } else {
        Swal.fire({
          icon: "error",
          title: "Verification Failed",
          text: response.data.error || "Invalid or expired OTP.",
        });
      }
    } catch (error) {
      console.error("Error verifying OTP:", error);
      Swal.fire({
        icon: "error",
        title: "Verification Error",
        text:
          error?.response?.data?.error ||
          "Failed to verify OTP. Please try again.",
      });
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="user-auth-wrapper">
      <div className="user-auth-card">
        {/* Simple Header */}
        <div className="user-auth-header">
          <div className="user-auth-top-row">
            <img src={logo} alt="Tekisky Mart" className="user-auth-brand-logo" />
            {!isCheckoutLogin && (
              <button type="button" className="user-auth-skip-link" onClick={handleSkip}>
                Skip &rarr;
              </button>
            )}
          </div>
          <h2>{isCheckoutLogin ? "Login to Checkout" : "Login or Signup"}</h2>
          <p>
            {isCheckoutLogin
              ? "Enter your mobile number to complete purchase"
              : "Enter your mobile number to continue"}
          </p>
        </div>

        {/* Body */}
        <div className="user-auth-body">
          {step === 1 ? (
            <form onSubmit={handleSendOtp}>
              <div className="user-auth-form-group">
                <label className="user-auth-label">Mobile Number</label>
                <div className="user-auth-input-wrapper">
                  <span className="user-auth-phone-prefix">+91</span>
                  <input
                    type="tel"
                    maxLength={10}
                    className="user-auth-input"
                    placeholder="Enter 10-digit number"
                    value={mobileNumber}
                    onChange={(e) => {
                      const val = e.target.value.replace(/\D/g, "").slice(0, 10);
                      setMobileNumber(val);
                    }}
                    required
                    autoFocus
                  />
                </div>
              </div>

              <button
                type="submit"
                className="user-auth-btn-primary"
                disabled={loading || mobileNumber.length !== 10}
              >
                {loading ? "Sending OTP..." : "Continue"}
              </button>
            </form>
          ) : (
            <form onSubmit={handleVerifyOtp}>
              <div className="user-auth-otp-info">
                <span>Code sent to <strong>+91 {mobileNumber}</strong></span>
                <button
                  type="button"
                  className="user-auth-change-btn"
                  onClick={() => setStep(1)}
                >
                  Edit
                </button>
              </div>

              <input
                type="text"
                maxLength={6}
                className="user-auth-otp-input"
                placeholder="------"
                value={otp}
                onChange={(e) => {
                  const val = e.target.value.replace(/\D/g, "").slice(0, 6);
                  setOtp(val);
                }}
                required
                autoFocus
              />

              <button
                type="submit"
                className="user-auth-btn-primary"
                disabled={loading || otp.length !== 6}
              >
                {loading ? "Verifying..." : "Verify & Continue"}
              </button>

              <div className="user-auth-resend-row">
                <span>Didn't get the code?</span>
                {timer > 0 ? (
                  <span>Resend in {timer}s</span>
                ) : (
                  <button
                    type="button"
                    className="user-auth-resend-btn"
                    onClick={handleSendOtp}
                    disabled={loading || !canResend}
                  >
                    Resend OTP
                  </button>
                )}
              </div>
            </form>
          )}
        </div>

        {/* Footer */}
        <div className="user-auth-footer">
          <Link to="/login" className="user-auth-admin-link">
            Admin / Seller Login &rarr;
          </Link>
        </div>
      </div>
    </div>
  );
};

export default UserLogin;
