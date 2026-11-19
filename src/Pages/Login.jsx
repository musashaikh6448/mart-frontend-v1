// Install axios if not already installed: npm install axios
import React, { useContext, useEffect, useState } from "react";
import axios from "axios";
import { Link, useLocation, useNavigate, useParams } from "react-router-dom";
import "../Assets/Styles/Login.css";
import "../Assets/Styles/AddProductForm.css";
import { Context } from "../common/Context";
import logo from "../Assets/Images/TekiskyMartNewLogo-removebg-preview.png";
import { GoEye, GoEyeClosed } from "react-icons/go";
import { Base_Url, loginAPI, sendLoginOtpAPI, loginWithOtpAPI } from "../common/Apis";

const Login = () => {
  const navigate = useNavigate();
  const [mobileNumber, setMobileNumber] = useState("");
  const [password, setPassword] = useState("");
  const [loginMethod, setLoginMethod] = useState("password"); // "password" or "otp"
  const [otp, setOtp] = useState("");
  const [otpSent, setOtpSent] = useState(false);
  const [otpTimer, setOtpTimer] = useState(60);
  const [canResend, setCanResend] = useState(false);
  const { Swal } = useContext(Context);
  const [showPassword, setShowPassword] = useState(false);
  const [loading, setLoading] = useState(false);

  const { id } = useParams();
  const location = useLocation();

  useEffect(() => {
    window.scrollTo(0, 0);
  }, [location.pathname, id]);

  // Timer effect for OTP
  useEffect(() => {
    let interval = null;
    if (otpSent && otpTimer > 0) {
      interval = setInterval(() => {
        setOtpTimer((prev) => prev - 1);
      }, 1000);
    } else if (otpTimer === 0) {
      setCanResend(true);
      if (interval) clearInterval(interval);
    }
    return () => {
      if (interval) clearInterval(interval);
    };
  }, [otpSent, otpTimer]);

  const handleSendOtp = async () => {
    if (!mobileNumber || mobileNumber.length !== 10) {
      Swal.fire({
        title: "Oops!",
        text: "Please enter a valid 10-digit mobile number",
        icon: "error",
      });
      return;
    }

    setLoading(true);
    try {
      const response = await axios.post(`${Base_Url}${sendLoginOtpAPI}`, {
        mobileNumber,
      });

      if (response?.data?.success) {
        setOtpSent(true);
        setOtpTimer(60);
        setCanResend(false);
        setOtp("");
        Swal.fire({
          title: "OTP Sent!",
          text: `Verification code sent to +91 ${mobileNumber}`,
          icon: "info",
          timer: 2000,
          showConfirmButton: false,
        });
      } else {
        Swal.fire({
          title: "Error",
          text: response?.data?.error || "Failed to send OTP",
          icon: "error",
        });
      }
    } catch (error) {
      console.error("Error sending login OTP:", error);
      Swal.fire({
        title: "Error",
        text: error?.response?.data?.error || "Failed to send OTP",
        icon: "error",
      });
    } finally {
      setLoading(false);
    }
  };

  const handleOtpLogin = async () => {
    if (!mobileNumber || mobileNumber.length !== 10) {
      Swal.fire({
        title: "Oops!",
        text: "Please enter a valid 10-digit mobile number",
        icon: "error",
      });
      return;
    }

    if (!otp || otp.length < 4) {
      Swal.fire({
        title: "Oops!",
        text: "Please enter the OTP sent to your mobile number",
        icon: "warning",
      });
      return;
    }

    setLoading(true);
    try {
      const response = await axios.post(`${Base_Url}${loginWithOtpAPI}`, {
        mobileNumber,
        otp: otp.trim(),
      });

      if (response?.data?.success) {
        Swal.fire({
          title: "Congratulations!",
          text: "Login Successful",
          icon: "success",
        });

        const role = response.data.user.role;
        if (role === "superadmin" || role === "seller") {
          localStorage.setItem("userRole", role);
          localStorage.setItem("mobileNumber", response.data.user.mobileNumber || mobileNumber);
          localStorage.setItem("token", response.data.token);
          navigate("/welcome");
        } else {
          // Regular customer - store customer token and go to home page
          localStorage.setItem("customerToken", response.data.token);
          localStorage.setItem("customerUser", JSON.stringify(response.data.user));
          localStorage.setItem("mobileNumber", response.data.user.mobileNumber || mobileNumber);
          localStorage.removeItem("userRole");
          localStorage.removeItem("token");
          navigate("/");
        }
      } else {
        Swal.fire({
          title: "Login Failed",
          text: response?.data?.error || "Invalid OTP",
          icon: "error",
        });
      }
    } catch (error) {
      console.error("OTP login error:", error);
      Swal.fire({
        title: "Error",
        text: error?.response?.data?.error || "Invalid OTP or login failed",
        icon: "error",
      });
    } finally {
      setLoading(false);
    }
  };

  const handleLogin = async () => {
    try {
      setLoading(true);
      if (!mobileNumber || !password) {
        Swal.fire({
          title: "Oops!",
          text: "Please enter a mobile number and password",
          icon: "error",
        });
        return;
      }
      if (mobileNumber.length !== 10) {
        Swal.fire({
          title: "Oops!",
          text: "Mobile number must be 10 digits long",
          icon: "error",
        });
        return;
      }

      const response = await axios.post(
        `${Base_Url}${loginAPI}`,
        {
          mobileNumber,
          password,
        }
      );

      if (response?.status === 200 || response?.data?.success) {
        Swal.fire({
          title: "Congratulations!",
          text: "Login Successful",
          icon: "success",
        });

        const role = response.data.user.role;
        if (role === "superadmin" || role === "seller") {
          localStorage.setItem("userRole", role);
          localStorage.setItem("mobileNumber", response.data.user.mobileNumber);
          localStorage.setItem("token", response.data.token);
          navigate("/welcome");
        } else {
          // Regular customer - store customer token and go to home page
          localStorage.setItem("customerToken", response.data.token);
          localStorage.setItem("customerUser", JSON.stringify(response.data.user));
          localStorage.setItem("mobileNumber", response.data.user.mobileNumber);
          localStorage.removeItem("userRole");
          localStorage.removeItem("token");
          navigate("/");
        }
      } else {
        Swal.fire({
          title: "Oops!",
          text: "Invalid mobile number or password",
          icon: "error",
        });
      }
    } catch (error) {
      console.error("Login error:", error);
      Swal.fire({
        title: "Oops!",
        text: error?.response?.data?.error || "Invalid mobile number or password",
        icon: "error",
      });
    } finally {
      setLoading(false);
    }
  };

  const togglePasswordVisibility = () => {
    setShowPassword(!showPassword);
  };

  return (
    <>
     {loading && (
        <div className="loader-container">
          <div className="spinner">
            <div></div>
            <div></div>
            <div></div>
            <div></div>
            <div></div>
          </div>
        </div>
      )}
      <div className="login-center">
        <div className="login-page-container" id="container">
          <div className="form-container sign-in">
            <form>
              <Link to="/">
                <img src={logo} alt="Tekisky Mart LOGO" />
              </Link>
              <h1>Sign In</h1>

              {/* Login Method Toggle */}
              <div style={{ display: "flex", gap: "8px", margin: "10px 0 15px", width: "100%" }}>
                <button
                  type="button"
                  onClick={() => {
                    setLoginMethod("password");
                    setOtpSent(false);
                  }}
                  style={{
                    flex: 1,
                    padding: "6px 10px",
                    fontSize: "12px",
                    fontWeight: "600",
                    background: loginMethod === "password" ? "#004aad" : "#e2e8f0",
                    color: loginMethod === "password" ? "#ffffff" : "#475569",
                    border: "none",
                    borderRadius: "6px",
                    cursor: "pointer",
                  }}
                >
                  Password
                </button>
                <button
                  type="button"
                  onClick={() => setLoginMethod("otp")}
                  style={{
                    flex: 1,
                    padding: "6px 10px",
                    fontSize: "12px",
                    fontWeight: "600",
                    background: loginMethod === "otp" ? "#004aad" : "#e2e8f0",
                    color: loginMethod === "otp" ? "#ffffff" : "#475569",
                    border: "none",
                    borderRadius: "6px",
                    cursor: "pointer",
                  }}
                >
                  Mobile OTP
                </button>
              </div>

              <label htmlFor="mobileNumber" className="lable">
                Mobile Number:
              </label>
              <input
                className="input"
                type="text"
                id="mobileNumber"
                value={mobileNumber}
                onChange={(e) => {
                  const onlyNumbers = e.target.value.replace(/[^0-9]/g, "");
                  const truncatedInput = onlyNumbers.slice(0, 10);
                  setMobileNumber(truncatedInput);
                }}
                pattern="[0-9]*"
                maxLength={10}
                placeholder="Enter 10-digit number"
              />

              {loginMethod === "password" ? (
                <>
                  <label className="lable" htmlFor="password">
                    Password:
                  </label>
                  <div className="password-input-container">
                    <input
                      className="input"
                      type={showPassword ? "text" : "password"}
                      id="password"
                      value={password}
                      onChange={(e) => setPassword(e.target.value)}
                    />
                    <div className="password-icon" onClick={togglePasswordVisibility}>
                      {showPassword ? <GoEyeClosed /> : <GoEye />}
                    </div>
                  </div>

                  <button type="button" onClick={handleLogin}>
                    Sign In
                  </button>
                </>
              ) : (
                <>
                  {otpSent ? (
                    <>
                      <label className="lable" htmlFor="otp">
                        Enter 6-digit OTP:
                      </label>
                      <input
                        className="input"
                        type="text"
                        id="otp"
                        maxLength={6}
                        value={otp}
                        onChange={(e) => setOtp(e.target.value.replace(/[^0-9]/g, "").slice(0, 6))}
                        placeholder="------"
                        style={{ textAlign: "center", letterSpacing: "4px", fontSize: "16px", fontWeight: "700" }}
                      />
                      <div style={{ display: "flex", justifyContent: "space-between", width: "100%", fontSize: "12px", margin: "4px 0 10px" }}>
                        <span style={{ color: "#64748b" }}>
                          {otpTimer > 0 ? `Resend in ${otpTimer}s` : ""}
                        </span>
                        {canResend && (
                          <button
                            type="button"
                            onClick={handleSendOtp}
                            style={{ background: "none", border: "none", color: "#004aad", fontWeight: "600", cursor: "pointer", textDecoration: "underline", padding: 0 }}
                          >
                            Resend OTP
                          </button>
                        )}
                      </div>

                      <button type="button" onClick={handleOtpLogin}>
                        Verify & Sign In
                      </button>
                    </>
                  ) : (
                    <button type="button" onClick={handleSendOtp} style={{ marginTop: "15px" }}>
                      Send OTP
                    </button>
                  )}
                </>
              )}
            </form>
          </div>

          <div className="toggle-container">
            <div className="toggle">
              <div className="toggle-panel toggle-right">
                <h1>Welcome To Tekisky Mart!</h1>
                {/* <p>Enter your personal details to use all of site features</p> */}
                <p>Admin / Seller Dashboard</p>
                {/* No need for the button with ID "login" in React */}
              </div>
            </div>
          </div>
        </div>
      </div>
    </>
  );
};

export default Login;
