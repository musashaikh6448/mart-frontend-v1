import React, { useState, useEffect } from "react";
import axios from "axios";
import Swal from "sweetalert2";
import {
  Base_Url,
  customerSendOtpAPI,
  customerVerifyOtpAPI,
  customerCartMergeAPI,
} from "./Apis";
import logo from "../Assets/Images/TekiskyMartNewLogo-removebg-preview.png";
import "../Assets/Styles/UserLoginModal.css";
import { IoClose } from "react-icons/io5";

const UserLoginModal = ({ isOpen, onClose, onSuccess, isCheckout = false }) => {
  const [mobileNumber, setMobileNumber] = useState("");
  const [otp, setOtp] = useState("");
  const [step, setStep] = useState(1); // 1 = Phone, 2 = OTP
  const [timer, setTimer] = useState(60);
  const [canResend, setCanResend] = useState(false);
  const [loading, setLoading] = useState(false);

  // Reset when modal opens/closes
  useEffect(() => {
    if (isOpen) {
      setStep(1);
      setMobileNumber("");
      setOtp("");
      setTimer(60);
      setCanResend(false);
    }
  }, [isOpen]);

  // Countdown timer for OTP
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

  // Never display the popup if the user or admin is already logged in
  const isCustomerLoggedIn = Boolean(
    localStorage.getItem("customerToken") || localStorage.getItem("customerUser")
  );
  const isAdminLoggedIn = Boolean(
    localStorage.getItem("token") || localStorage.getItem("userRole")
  );

  if (!isOpen || isCustomerLoggedIn || isAdminLoggedIn) return null;

  // Handle Skip / Close
  const handleSkip = () => {
    sessionStorage.setItem("guestSkipped", "true");
    localStorage.setItem("guestSkipped", "true");
    if (onClose) onClose();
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

        localStorage.setItem("customerToken", token);
        localStorage.setItem("customerUser", JSON.stringify(customer));
        localStorage.setItem("mobileNumber", customer.mobileNumber);
        sessionStorage.setItem("guestSkipped", "true");

        // Sync guest cart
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
          console.warn("Cart sync notice:", syncErr);
        }

        Swal.fire({
          icon: "success",
          title: "Login Successful 🎉",
          text: `Welcome, ${customer.name || "Customer"}!`,
          timer: 1500,
          showConfirmButton: false,
        });

        if (onSuccess) onSuccess(customer);
        if (onClose) onClose();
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
    <div className="auth-modal-overlay" onClick={handleSkip}>
      <div className="auth-modal-content" onClick={(e) => e.stopPropagation()}>
        <button
          type="button"
          className="auth-modal-close-btn"
          onClick={handleSkip}
          title="Close / Skip"
        >
          <IoClose />
        </button>

        <div className="auth-modal-header">
          <img src={logo} alt="Tekisky Mart" className="auth-modal-logo" />
          <h2>{isCheckout ? "Login to Checkout" : "Welcome to Tekisky Mart"}</h2>
          <p>
            {isCheckout
              ? "Enter your mobile number to complete your purchase"
              : "Login or Sign up with your mobile number"}
          </p>
        </div>

        <div className="auth-modal-body">
          {step === 1 ? (
            <form onSubmit={handleSendOtp}>
              <div className="auth-modal-form-group">
                <label className="auth-modal-label">Mobile Number</label>
                <div className="auth-modal-input-wrapper">
                  <span className="auth-modal-phone-prefix">+91</span>
                  <input
                    type="tel"
                    maxLength={10}
                    className="auth-modal-input"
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
                className="auth-modal-btn-primary"
                disabled={loading || mobileNumber.length !== 10}
              >
                {loading ? "Sending OTP..." : "Get OTP Verification Code"}
              </button>

              {!isCheckout && (
                <button
                  type="button"
                  className="auth-modal-skip-btn"
                  onClick={handleSkip}
                >
                  Skip & Continue Browsing &rarr;
                </button>
              )}
            </form>
          ) : (
            <form onSubmit={handleVerifyOtp}>
              <div className="auth-modal-otp-info">
                <span>Code sent to <strong>+91 {mobileNumber}</strong></span>
                <button
                  type="button"
                  className="auth-modal-change-btn"
                  onClick={() => setStep(1)}
                >
                  Edit
                </button>
              </div>

              <input
                type="text"
                maxLength={6}
                className="auth-modal-otp-input"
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
                className="auth-modal-btn-primary"
                disabled={loading || otp.length !== 6}
              >
                {loading ? "Verifying..." : "Verify & Continue"}
              </button>

              <div className="auth-modal-resend-row">
                <span>Didn't receive code?</span>
                {timer > 0 ? (
                  <span>Resend in {timer}s</span>
                ) : (
                  <button
                    type="button"
                    className="auth-modal-resend-btn"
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
      </div>
    </div>
  );
};

export default UserLoginModal;
