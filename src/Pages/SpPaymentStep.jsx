import React, { useContext, useEffect, useState } from "react";
import { Col, Row } from "react-bootstrap";
import { useLocation, useNavigate, useParams } from "react-router-dom";
import Modal from "react-modal";
import axios from "axios";
import { Base_Url, saveOrderProductAPI, sendOtpAPI, verifyOtpAPI } from "../common/Apis";
import { Context } from "../common/Context";
import "../Assets/Styles/PaymentSteps.css";
import { IoIosPhonePortrait } from "react-icons/io";
import { FaWhatsapp } from "react-icons/fa";
import { MdOutlineVerifiedUser } from "react-icons/md";

const SpPaymentStep = () => { 
  const { id } = useParams();
  const location = useLocation();

  useEffect(() => {
    window.scrollTo(0, 0);
  }, [location.pathname, id]);
  const {
    singleSubTotal,
    singleSavedAmount,
    singleDeliveryCharge,
    singleGrandTotal,
    ToastContainer,
    singleItems,
    setCustomerDetail,
    customerDetail,
    Swal,
  } = useContext(Context);
  const [showPopup, setShowPopup] = useState(false);
  const [responseData, setResponseData] = useState([]);

  const navigate = useNavigate();
  const [formData, setFormData] = useState(customerDetail);
  const [, setErrors] = useState({});

  const [modalIsOpen, setModalIsOpen] = useState(false);
  const [loading, setLoading] = useState(false);

  // OTP Verification States
  const [isPhoneVerified, setIsPhoneVerified] = useState(false);
  const [showOtpField, setShowOtpField] = useState(false);
  const [enteredOtp, setEnteredOtp] = useState("");
  const [otpTimer, setOtpTimer] = useState(60);
  const [canResendOtp, setCanResendOtp] = useState(false);
  const [otpLoading, setOtpLoading] = useState(false);

  useEffect(() => {
    const customerToken = localStorage.getItem("customerToken");
    if (!customerToken) {
      navigate(`/user-login?redirect=${encodeURIComponent(location.pathname)}`);
      return;
    }

    try {
      const customerUser = JSON.parse(localStorage.getItem("customerUser") || "{}");
      if (customerUser && customerUser.mobileNumber) {
        setFormData((prev) => ({
          ...prev,
          fullName: prev.fullName || customerUser.name || "",
          phoneNumber: prev.phoneNumber || customerUser.mobileNumber || "",
          AlternateNumber: prev.AlternateNumber || customerUser.alternateMobile || "",
        }));
        setIsPhoneVerified(true);
      }
    } catch (e) {
      console.error("Error parsing customerUser:", e);
    }
  }, [navigate, location.pathname]);

  useEffect(() => {
    let interval = null;
    if (showOtpField && otpTimer > 0) {
      interval = setInterval(() => {
        setOtpTimer((prev) => prev - 1);
      }, 1000);
    } else if (otpTimer === 0) {
      setCanResendOtp(true);
      if (interval) clearInterval(interval);
    }
    return () => {
      if (interval) clearInterval(interval);
    };
  }, [showOtpField, otpTimer]);

  const openModal = () => {
    setModalIsOpen(true);
  };

  const closeModal = () => {
    setModalIsOpen(false);
  };

  // Send OTP handler
  const handleSendOtp = async () => {
    if (!formData.phoneNumber || formData.phoneNumber.length !== 10) {
      Swal.fire({
        title: "Error!",
        text: "Please enter a valid 10-digit WhatsApp number",
        icon: "error",
      });
      return;
    }

    setOtpLoading(true);
    try {
      const response = await axios.post(`${Base_Url}${sendOtpAPI}`, {
        mobileNumber: formData.phoneNumber,
      });

      if (response.data.success) {
        setShowOtpField(true);
        setEnteredOtp("");
        setOtpTimer(60);
        setCanResendOtp(false);
        Swal.fire({
          title: "OTP Sent!",
          text: `A 6-digit OTP has been sent via SMS to +91 ${formData.phoneNumber}`,
          icon: "info",
          timer: 2500,
          showConfirmButton: false,
        });
      } else {
        Swal.fire({
          title: "Error Sending OTP",
          text: response.data.message || "Could not send OTP. Please try again.",
          icon: "error",
        });
      }
    } catch (error) {
      console.error("Error sending OTP:", error);
      Swal.fire({
        title: "Failed to Send OTP",
        text:
          error?.response?.data?.message ||
          "Network error while sending OTP. Please check the mobile number.",
        icon: "error",
      });
    } finally {
      setOtpLoading(false);
    }
  };

  // Verify OTP handler
  const handleVerifyOtp = async () => {
    if (!enteredOtp || enteredOtp.trim().length < 4) {
      Swal.fire({
        title: "Invalid OTP",
        text: "Please enter the 6-digit verification code sent to your phone",
        icon: "warning",
      });
      return;
    }

    setOtpLoading(true);
    try {
      const verifyRes = await axios.post(`${Base_Url}${verifyOtpAPI}`, {
        mobileNumber: formData.phoneNumber,
        otp: enteredOtp.trim(),
      });

      if (verifyRes.data.success) {
        setIsPhoneVerified(true);
        setShowOtpField(false);
        Swal.fire({
          title: "Verified! 🎉",
          text: "Mobile number verified successfully!",
          icon: "success",
          timer: 2000,
          showConfirmButton: false,
        });
      } else {
        Swal.fire({
          title: "Verification Failed",
          text: verifyRes.data.message || "Invalid OTP entered.",
          icon: "error",
        });
      }
    } catch (error) {
      console.error("OTP verification error:", error);
      Swal.fire({
        title: "Verification Error",
        text:
          error?.response?.data?.message ||
          "Failed to verify OTP. Please try again.",
        icon: "error",
      });
    } finally {
      setOtpLoading(false);
    }
  };

  // Submit Order from Preview Modal
  const handleSubmit = async () => {
    setLoading(true);
    try {
      const payload = {
        customerName: formData.fullName,
        mobileNumber: formData.phoneNumber,
        alternateNumber: formData.AlternateNumber,
        landmark: formData.landMark,
        pincode: formData.pincode,
        address: formData.additionalAdd,
        products: [],
        totalAmount: singleGrandTotal,
        otp: enteredOtp.trim() || undefined,
      };

      const selectedProducts = [];
      const quantity = singleItems?.quantity ? Number(singleItems.quantity) : 1;
      const chosenVariant = singleItems?.selectedVariant;

      selectedProducts.push({
        product: singleItems.product._id || singleItems._id,
        quantity: quantity,
        ...(chosenVariant
          ? {
              variantId: chosenVariant.variantId,
              variantLabel: chosenVariant.label,
              variantAttributes: chosenVariant.attributes || {},
            }
          : {}),
      });

      payload.products = selectedProducts;

      const orderResponse = await axios.post(
        `${Base_Url}${saveOrderProductAPI}`,
        payload
      );
      const data = orderResponse?.data;
      setResponseData(data);

      if (data.success || orderResponse.status === 201) {
        closeModal();
        const orderId = data?.order?.orderId;

        Swal.fire({
          title: "Order Placed Successfully! 🎉",
          html: `Your Order ID: <b>${orderId}</b><br/>Your order has been placed successfully.<br/>Our Team will contact you shortly.`,
          icon: "success",
          confirmButtonText: "Okay",
        }).then(() => {
          navigate("/");
        });
      } else {
        Swal.fire({
          title: "Order Failed",
          text: data.message || "Error while saving order.",
          icon: "error",
        });
      }
    } catch (error) {
      console.error("Order submission error:", error);
      Swal.fire({
        title: "Network Error",
        text:
          error?.response?.data?.message ||
          "There was an error placing the order. Please try again.",
        icon: "error",
      });
    } finally {
      setLoading(false);
    }
  };

  const handleInputChange = (event) => {
    const { name, value } = event.target;

    if (name === "phoneNumber") {
      const numericValue = value.replace(/[^0-9-]/g, "");
      const maxLength = 10;
      const truncatedValue = numericValue.slice(0, maxLength);
      const intValue = parseInt(truncatedValue, 10);
      const isValidNumber = !isNaN(intValue) && intValue >= 0;

      // If phone number changes, reset verification
      if (truncatedValue !== formData.phoneNumber) {
        setIsPhoneVerified(false);
        setShowOtpField(false);
        setEnteredOtp("");
      }

      setFormData((prevData) => ({
        ...prevData,
        phoneNumber: isValidNumber ? truncatedValue : "",
      }));
      setErrors((prevErrors) => ({
        ...prevErrors,
        [name]: isValidNumber ? "" : "Please enter a valid 10-digit number",
      }));
    } else if (name === "AlternateNumber") {
      const numericValue = value.replace(/[^0-9-]/g, "");
      const maxLength = 10;
      const truncatedValue = numericValue.slice(0, maxLength);
      const intValue = parseInt(truncatedValue, 10);
      const isValidNumber = !isNaN(intValue) && intValue >= 0;
      setFormData((prevData) => ({
        ...prevData,
        AlternateNumber: isValidNumber ? truncatedValue : "",
      }));
    } else if (
      name === "aadharNumber" ||
      name === "pincode" ||
      name === "rationCardNo"
    ) {
      const numericValue = value.replace(/[^0-9]/g, "");
      const maxLength =
        name === "aadharNumber" ? 12 : name === "pincode" ? 6 : 16;
      const truncatedValue = numericValue.slice(0, maxLength);
      setFormData((prevData) => ({ ...prevData, [name]: truncatedValue }));
    } else if (name === "age") {
      const ageValue = parseInt(value, 10);
      const isValidAge = !isNaN(ageValue) && ageValue >= 1 && ageValue <= 120;

      setErrors((prevErrors) => ({
        ...prevErrors,
        [name]: isValidAge ? "" : "Age must be between 1 and 120",
      }));
      setFormData((prevData) => ({
        ...prevData,
        [name]: isValidAge ? ageValue : "",
      }));
    } else {
      setErrors((prevErrors) => ({ ...prevErrors, [name]: "" }));
      setFormData((prevData) => ({ ...prevData, [name]: value }));
    }

    setCustomerDetail((prevCustomerDetail) => ({
      ...prevCustomerDetail,
      [name]: value,
    }));
  };

  const handleNext = (e) => {
    e.preventDefault();
    const { phoneNumber } = formData;

    if (!phoneNumber || phoneNumber.length !== 10) {
      Swal.fire({
        title: "Error!",
        text: "Please enter a valid 10-digit WhatsApp number",
        icon: "error",
      });
      return;
    }

    if (!isPhoneVerified) {
      Swal.fire({
        title: "Mobile Verification Required",
        text: "Please verify your mobile number with OTP before proceeding to checkout.",
        icon: "warning",
        confirmButtonText: "Verify Now",
      }).then(() => {
        if (!showOtpField) {
          handleSendOtp();
        }
      });
      return;
    }

    const requiredFields = [
      "phoneNumber",
      "fullName",
      "landMark",
      "pincode",
      "additionalAdd",
    ];

    let hasError = false;
    requiredFields.forEach((field) => {
      if (!formData[field]) {
        setErrors((prevErrors) => ({
          ...prevErrors,
          [field]: " ",
        }));
        hasError = true;
      }
    });

    if (hasError) {
      Swal.fire({
        title: "Warning!",
        text: "All mandatory fields are required",
        icon: "error",
      });
    } else {
      openModal();
    }
  };


  const handlePrevious = () => {
    //  setSingleItems({})
    //  navigate(`/single-product/${singleItems.product._id}`)
    navigate(`/`);
  };

  return (
    <div>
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

      <h2 className="first-container-heading payment-heading">Payment Step</h2>

      <div className="stepContiner">
        <ToastContainer />
        <div style={{ width: "80%", margin: " 30px auto" }}>
          <form action="">
            <>
              <div>
                <Row className="Row">
                  <Col xs={12} md={4} xl={4}>
                    <div className="Formlabel">
                      Name
                      <span className="error-message">⁕</span>{" "}
                    </div>
                  </Col>
                  <Col xs={12} md={6} xl={6}>
                    <input
                      type="text"
                      className="MyInput"
                      placeholder="Enter Name"
                      name="fullName"
                      value={formData.fullName}
                      onChange={handleInputChange}
                    />
                  </Col>
                  <Col xs={12} md={4} xl={4}>
                    {" "}
                    <div className="Formlabel">
                      Enter Your WhatsApp Number
                      <FaWhatsapp
                        style={{ fontSize: "30px", color: "green" }}
                      />
                      <span className="error-message">⁕</span>{" "}
                    </div>
                  </Col>
                  <Col xs={12} md={6} xl={6}>
                    <div className="phone-input-wrapper">
                      <input
                        type="number"
                        className="MyInput phone-input-field"
                        placeholder="Enter Your WhatsApp Number"
                        name="phoneNumber"
                        value={formData.phoneNumber}
                        onChange={handleInputChange}
                      />
                      {isPhoneVerified ? (
                        <span className="phone-verified-badge">
                          <MdOutlineVerifiedUser style={{ fontSize: "16px" }} /> Verified
                        </span>
                      ) : (
                        formData.phoneNumber &&
                        formData.phoneNumber.length === 10 && (
                          <button
                            type="button"
                            className="verify-phone-btn"
                            onClick={handleSendOtp}
                            disabled={otpLoading}
                          >
                            {otpLoading ? "Sending..." : "Verify"}
                          </button>
                        )
                      )}
                    </div>

                    {/* Inline OTP Verification Box */}
                    {showOtpField && !isPhoneVerified && (
                      <div className="inline-otp-card">
                        <div className="inline-otp-title">
                          <span>Enter 6-digit OTP sent via SMS:</span>
                        </div>
                        <div className="inline-otp-row">
                          <input
                            type="text"
                            maxLength={6}
                            value={enteredOtp}
                            onChange={(e) => {
                              const val = e.target.value
                                .replace(/[^0-9]/g, "")
                                .slice(0, 6);
                              setEnteredOtp(val);
                            }}
                            placeholder="------"
                            className="inline-otp-input"
                            autoFocus
                          />
                          <button
                            type="button"
                            className="inline-otp-submit-btn"
                            onClick={handleVerifyOtp}
                            disabled={otpLoading || enteredOtp.length < 4}
                          >
                            {otpLoading ? "Verifying..." : "Verify OTP"}
                          </button>
                        </div>
                        <div className="inline-otp-footer">
                          <span>
                            {!canResendOtp && otpTimer > 0 ? (
                              `Resend in ${otpTimer}s`
                            ) : (
                              <button
                                type="button"
                                className="inline-otp-resend"
                                onClick={handleSendOtp}
                                disabled={otpLoading || !canResendOtp}
                              >
                                Resend OTP
                              </button>
                            )}
                          </span>
                        </div>
                      </div>
                    )}
                  </Col>

                  <Col xs={12} md={4} xl={4}>
                    {" "}
                    <div className="Formlabel">
                      Phone Number
                      <IoIosPhonePortrait
                        style={{ fontSize: "30px", color: "#004AAD" }}
                      />
                      {/* <span className="error-message">⁕</span>{" "} */}
                    </div>
                  </Col>
                  <Col xs={12} md={6} xl={6}>
                    <input
                      type="number"
                      className="MyInput"
                      placeholder="Enter Phone Number"
                      name="AlternateNumber"
                      value={formData.AlternateNumber}
                      onChange={handleInputChange}
                    />
                  </Col>

                  <Col xs={12} md={4} xl={4}>
                    {" "}
                    <div className="Formlabel">
                      Address Details
                      <span className="error-message">⁕</span>{" "}
                    </div>
                  </Col>
                  <Col xs={12} md={6} xl={6}>
                    <textarea
                      style={{ height: "auto" }}
                      type="textarea"
                      rows="4"
                      className="MyInput"
                      placeholder="Enter House No, Bulding ,Company ,Appartment ,Area Colony , Street , Sector , Village"
                      name="additionalAdd"
                      value={formData.additionalAdd}
                      onChange={handleInputChange}
                    />
                  </Col>
                  <Col xs={12} md={4} xl={4}>
                    {" "}
                    <div className="Formlabel">
                      Landmark
                      <span className="error-message">⁕</span>{" "}
                    </div>
                  </Col>
                  <Col xs={12} md={6} xl={6}>
                    <input
                      type="text"
                      className="MyInput"
                      placeholder="Enter Landmark e.g. near IT park"
                      name="landMark"
                      value={formData.landMark}
                      onChange={handleInputChange}
                    />
                  </Col>
                  <Col xs={12} md={4} xl={4}>
                    {" "}
                    <div className="Formlabel">
                      Pin Code
                      <span className="error-message">⁕</span>{" "}
                    </div>
                  </Col>
                  <Col xs={12} md={6} xl={6}>
                    <input
                      type="text"
                      className="MyInput"
                      placeholder="Enter pincode"
                      name="pincode"
                      value={formData.pincode}
                      onChange={handleInputChange}
                    />
                  </Col>

                  <Col xs={12} md={6} xl={6}></Col>
                  <Col xs={12} md={12} xl={12}>
                    {" "}
                    <div
                      style={{
                        float: "right",
                        margin: "10px",
                        display: "flex",
                        width: "100%",
                        justifyContent: "center",
                      }}
                    >
                      <button className="NextBtn" onClick={handlePrevious}>
                        Previous
                      </button>
                      <button className="NextBtn" onClick={handleNext}>
                        Next
                      </button>
                    </div>
                  </Col>
                </Row>
              </div>
            </>
          </form>
        </div>
      </div>
      <div className="modalDiv">
        <Modal
          isOpen={modalIsOpen}
          onRequestClose={closeModal}
          contentLabel="Order Preview"
          // className={"payment-model"}
        >
          <div>
            <div style={{ width: "80%", margin: "20px auto" }}></div>
            <div className="cx-cart ">
              <Row>
                <Col xs={12} md={12} xl={12}>
                  <div className="cx-heading">
                    <h3>Shipping Cart</h3>
                  </div>
                </Col>
                <Col xs={12} md={8} xl={8}>
                  <div className="customerDetail">
                    <div>
                      <span style={{ fontWeight: "bold" }}>Name</span>
                      <span>{formData.fullName}</span>
                    </div>
                    <div>
                      <span style={{ fontWeight: "bold" }}>
                        WhatsApp Number
                      </span>
                      <span>{formData.phoneNumber}</span>
                    </div>
                    <div>
                      <span style={{ fontWeight: "bold" }}>Phone Number</span>
                      <span>{formData.AlternateNumber}</span>
                    </div>
                    <div>
                      <span style={{ fontWeight: "bold" }}>Landmark</span>
                      <span>{formData.landMark}</span>
                    </div>
                    <div>
                      <span style={{ fontWeight: "bold" }}>Pin Code</span>
                      <span>{formData.pincode}</span>
                    </div>
                    <div>
                      <span>Address Details</span>
                      <span>{formData.additionalAdd}</span>
                    </div>
                  </div>
                </Col>
                <Col xs={12} md={4} xl={4}>
                  <div className="item-total totalCart">
                    <h4 style={{ marginBottom: "1rem" }}>Cart Total</h4>
                    <div>
                      {singleItems?.product && (
                        <div
                          style={{
                            fontSize: "13px",
                            color: "#334155",
                            marginBottom: "0.75rem",
                            paddingBottom: "0.5rem",
                            borderBottom: "1px dashed #cbd5e1",
                          }}
                        >
                          <strong>{singleItems.product.productName}</strong>
                          {singleItems.selectedVariant?.label ? (
                            <span style={{ color: "#004aad", fontWeight: 600 }}>
                              {" "}({singleItems.selectedVariant.label})
                            </span>
                          ) : null}
                          <div>Qty: {singleItems.quantity || 1}</div>
                        </div>
                      )}
                      <h5 className="totalDiv">
                        <span>Subtotal</span>
                        <span>{singleSubTotal} &#8377;</span>
                      </h5>
                      <h5 style={{ fontWeight: "600", marginBottom: "1rem" }}>
                        Shipping
                      </h5>
                      <h6>
                        <b style={{ color: "#004AAD" }}>
                          Delivery charge 30 rupees below 500₹{" "}
                        </b>
                        <br />
                        <b style={{ color: "#004AAD" }}>
                          Free delivery for order above 500₹{" "}
                        </b>
                      </h6>
                      <h6
                        style={{
                          color: "green",
                          marginBottom: "1rem",
                          fontSize: "18px",
                          fontWeight: "800",
                        }}
                        className="totalDiv"
                      >
                        <span>saved Amount : </span>
                        <span> {singleSavedAmount}&#8377; </span>
                      </h6>

                      <h5
                        style={{ fontWeight: "600", marginBottom: "1rem" }}
                        className="totalDiv"
                      >
                        <span>Delivery Charge :</span>
                        <span>{singleDeliveryCharge}&#8377;</span>
                      </h5>
                      <h5
                        style={{
                          fontWeight: "600",
                          marginBottom: "1rem",
                          borderTop: "1px solid gray",
                          borderBottom: "1px solid gray",
                          padding: "10px 0px",
                        }}
                        className="totalDiv"
                      >
                        <span>Order Total :</span>
                        <span>{singleGrandTotal} &#8377;</span>
                      </h5>
                      <h6 style={{ fontWeight: "600", marginBottom: "1rem" }}>
                        Pay on Delivery
                      </h6>
                      <h6 style={{ fontWeight: "600", marginBottom: "1rem" }}>
                        As of now we deliver only in Nanded and near by areas
                      </h6>
                      {/* <button style={{width:"100%",marginBottom:"0.5rem"}} className="checkoutBtn" onClick={()=>navigate('/payment_step')}>Proceed To Checkout</button> */}
                    </div>
                  </div>
                </Col>
              </Row>
            </div>

            <div
              style={{ textAlign: "center", margin: "20px", display: "flex" }}
            >
              <button onClick={closeModal} className="NextBtn">
                Back
              </button>
              <button onClick={handleSubmit} className="NextBtn">
                Submit
              </button>
            </div>
          </div>
        </Modal>


        {showPopup && (
          <div className="popup-overlay" onClick={() => setShowPopup(false)}>
            <div className="popup-container">
              <div className="card">
                <div className="circle-container">
                  <i className="checkmark">✓</i>
                </div>
                <h1 className="title">Order Successfull</h1>
                <h5>Your order Id : {responseData?.order?.orderId}</h5>
                <p className="message">
                  Your order has been placed successfully
                  <br /> Our Team will contact you shortly.
                </p>
              </div>
            </div>
          </div>
        )}
      </div>
    </div>
  );
};

export default SpPaymentStep;
