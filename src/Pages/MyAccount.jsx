import React, { useState, useEffect } from "react";
import { useNavigate, Link } from "react-router-dom";
import axios from "axios";
import Swal from "sweetalert2";
import {
  Base_Url,
  customerMeAPI,
  customerProfileAPI,
  customerOrdersAPI,
  customerAddressesAPI,
  customerWishlistAPI,
} from "../common/Apis";
import "../Assets/Styles/MyAccount.css";
import {
  FaUser,
  FaShoppingBag,
  FaMapMarkerAlt,
  FaHeart,
  FaSignOutAlt,
  FaPlus,
  FaTrash,
  FaBoxOpen,
} from "react-icons/fa";

const MyAccount = () => {
  const navigate = useNavigate();
  const token = localStorage.getItem("customerToken");

  const [activeTab, setActiveTab] = useState("profile");
  const [loading, setLoading] = useState(true);

  // User details
  const [customer, setCustomer] = useState(null);
  const [profileForm, setProfileForm] = useState({
    name: "",
    email: "",
    alternateMobile: "",
  });

  // Orders, addresses, wishlist
  const [orders, setOrders] = useState([]);
  const [addresses, setAddresses] = useState([]);
  const [wishlist, setWishlist] = useState([]);

  // Address form modal/state
  const [showAddressForm, setShowAddressForm] = useState(false);
  const [newAddress, setNewAddress] = useState({
    fullName: "",
    mobileNumber: "",
    address: "",
    landmark: "",
    pincode: "",
    city: "Nanded",
    state: "Maharashtra",
    isDefault: false,
  });

  // Redirect if not authenticated
  useEffect(() => {
    if (!token) {
      navigate("/user-login?redirect=/my-account");
    }
  }, [token, navigate]);

  // Fetch initial profile
  useEffect(() => {
    if (!token) return;

    const fetchProfileData = async () => {
      setLoading(true);
      try {
        const res = await axios.get(`${Base_Url}${customerMeAPI}`, {
          headers: { Authorization: `Bearer ${token}` },
        });

        if (res.data.success) {
          const cust = res.data.customer;
          setCustomer(cust);
          setProfileForm({
            name: cust.name || "",
            email: cust.email || "",
            alternateMobile: cust.alternateMobile || "",
          });
          setAddresses(cust.addresses || []);
        }
      } catch (err) {
        console.error("Failed to fetch customer profile:", err);
        if (err.response && (err.response.status === 401 || err.response.status === 403)) {
          localStorage.removeItem("customerToken");
          localStorage.removeItem("customerUser");
          navigate("/user-login?redirect=/my-account");
        }
      } finally {
        setLoading(false);
      }
    };

    fetchProfileData();
  }, [token, navigate]);

  // Fetch orders when orders tab is clicked
  useEffect(() => {
    if (activeTab === "orders" && token) {
      const fetchOrders = async () => {
        try {
          const res = await axios.get(`${Base_Url}${customerOrdersAPI}`, {
            headers: { Authorization: `Bearer ${token}` },
          });
          if (res.data.success) {
            setOrders(res.data.orders || []);
          }
        } catch (err) {
          console.error("Failed to fetch customer orders:", err);
        }
      };
      fetchOrders();
    }
  }, [activeTab, token]);

  // Fetch addresses when addresses tab is clicked
  useEffect(() => {
    if (activeTab === "addresses" && token) {
      const fetchAddresses = async () => {
        try {
          const res = await axios.get(`${Base_Url}${customerAddressesAPI}`, {
            headers: { Authorization: `Bearer ${token}` },
          });
          if (res.data.success) {
            setAddresses(res.data.addresses || []);
          }
        } catch (err) {
          console.error("Failed to fetch addresses:", err);
        }
      };
      fetchAddresses();
    }
  }, [activeTab, token]);

  // Fetch wishlist when wishlist tab is clicked
  useEffect(() => {
    if (activeTab === "wishlist" && token) {
      const fetchWishlist = async () => {
        try {
          const res = await axios.get(`${Base_Url}${customerWishlistAPI}`, {
            headers: { Authorization: `Bearer ${token}` },
          });
          if (res.data.success) {
            setWishlist(res.data.wishlist || []);
          }
        } catch (err) {
          console.error("Failed to fetch wishlist:", err);
        }
      };
      fetchWishlist();
    }
  }, [activeTab, token]);

  // Update profile handler
  const handleUpdateProfile = async (e) => {
    e.preventDefault();
    try {
      const res = await axios.patch(
        `${Base_Url}${customerProfileAPI}`,
        profileForm,
        { headers: { Authorization: `Bearer ${token}` } }
      );

      if (res.data.success) {
        setCustomer(res.data.customer);
        localStorage.setItem("customerUser", JSON.stringify(res.data.customer));
        Swal.fire({
          icon: "success",
          title: "Profile Updated",
          text: "Your profile details have been saved.",
          timer: 1500,
          showConfirmButton: false,
        });
      }
    } catch (err) {
      console.error("Profile update error:", err);
      Swal.fire({
        icon: "error",
        title: "Update Failed",
        text: err?.response?.data?.error || "Could not update profile.",
      });
    }
  };

  // Add Address handler
  const handleAddAddress = async (e) => {
    e.preventDefault();
    try {
      const res = await axios.post(
        `${Base_Url}${customerAddressesAPI}`,
        newAddress,
        { headers: { Authorization: `Bearer ${token}` } }
      );

      if (res.data.success) {
        setAddresses(res.data.addresses);
        setShowAddressForm(false);
        setNewAddress({
          fullName: "",
          mobileNumber: "",
          address: "",
          landmark: "",
          pincode: "",
          city: "Nanded",
          state: "Maharashtra",
          isDefault: false,
        });
        Swal.fire({
          icon: "success",
          title: "Address Saved",
          timer: 1500,
          showConfirmButton: false,
        });
      }
    } catch (err) {
      console.error("Address save error:", err);
      Swal.fire({
        icon: "error",
        title: "Error",
        text: err?.response?.data?.error || "Could not save address.",
      });
    }
  };

  // Delete Address handler
  const handleDeleteAddress = async (addressId) => {
    const confirm = await Swal.fire({
      title: "Delete this address?",
      text: "Are you sure you want to remove this saved address?",
      icon: "warning",
      showCancelButton: true,
      confirmButtonColor: "#ef4444",
      confirmButtonText: "Yes, Delete",
    });

    if (confirm.isConfirmed) {
      try {
        const res = await axios.delete(
          `${Base_Url}${customerAddressesAPI}/${addressId}`,
          { headers: { Authorization: `Bearer ${token}` } }
        );
        if (res.data.success) {
          setAddresses(res.data.addresses);
          Swal.fire({
            icon: "success",
            title: "Address Deleted",
            timer: 1200,
            showConfirmButton: false,
          });
        }
      } catch (err) {
        Swal.fire({
          icon: "error",
          title: "Error",
          text: err?.response?.data?.error || "Failed to delete address.",
        });
      }
    }
  };

  // Customer Logout handler
  const handleLogout = () => {
    Swal.fire({
      title: "Log Out?",
      text: "Are you sure you want to sign out of your account?",
      icon: "question",
      showCancelButton: true,
      confirmButtonColor: "#004aad",
      confirmButtonText: "Log Out",
    }).then((result) => {
      if (result.isConfirmed) {
        localStorage.removeItem("customerToken");
        localStorage.removeItem("customerUser");
        localStorage.removeItem("mobileNumber");
        Swal.fire({
          icon: "success",
          title: "Logged Out",
          text: "You have been logged out successfully.",
          timer: 1500,
          showConfirmButton: false,
        }).then(() => {
          navigate("/");
        });
      }
    });
  };

  if (loading) {
    return (
      <div className="my-account-page-wrapper">
        <div className="my-account-container" style={{ textAlign: "center", padding: "60px 0" }}>
          <h3>Loading Account...</h3>
        </div>
      </div>
    );
  }

  return (
    <div className="my-account-page-wrapper">
      <div className="my-account-container">
        {/* Page Header */}
        <div className="my-account-header">
          <h1 className="my-account-title">My Account</h1>
          <p className="my-account-subtitle">Manage your profile, view orders, and manage addresses</p>
        </div>

        {/* Main Grid */}
        <div className="my-account-grid">
          {/* Left Sidebar */}
          <div className="my-account-sidebar">
            <div className="account-user-card">
              <div className="account-avatar">
                {customer?.name ? customer.name.charAt(0).toUpperCase() : "U"}
              </div>
              <div className="account-user-info">
                <h3>{customer?.name || "Customer"}</h3>
                <p>+91 {customer?.mobileNumber}</p>
              </div>
            </div>

            <ul className="account-nav-list">
              <li
                className={`account-nav-item ${activeTab === "profile" ? "active" : ""}`}
                onClick={() => setActiveTab("profile")}
              >
                <FaUser className="account-nav-icon" /> My Profile
              </li>
              <li
                className={`account-nav-item ${activeTab === "orders" ? "active" : ""}`}
                onClick={() => setActiveTab("orders")}
              >
                <FaShoppingBag className="account-nav-icon" /> My Orders
              </li>
              <li
                className={`account-nav-item ${activeTab === "addresses" ? "active" : ""}`}
                onClick={() => setActiveTab("addresses")}
              >
                <FaMapMarkerAlt className="account-nav-icon" /> My Addresses
              </li>
              <li
                className={`account-nav-item ${activeTab === "wishlist" ? "active" : ""}`}
                onClick={() => setActiveTab("wishlist")}
              >
                <FaHeart className="account-nav-icon" /> My Wishlist
              </li>
              <li className="account-nav-item logout-item" onClick={handleLogout}>
                <FaSignOutAlt className="account-nav-icon" /> Log Out
              </li>
            </ul>
          </div>

          {/* Right Content Area */}
          <div className="my-account-content-card">
            {/* 1. Profile Tab */}
            {activeTab === "profile" && (
              <div>
                <h2 className="content-section-title">Personal Profile</h2>
                <form onSubmit={handleUpdateProfile}>
                  <div className="account-form-grid">
                    <div className="account-field-group">
                      <label className="account-field-label">Full Name</label>
                      <input
                        type="text"
                        className="account-field-input"
                        value={profileForm.name}
                        onChange={(e) =>
                          setProfileForm({ ...profileForm, name: e.target.value })
                        }
                        placeholder="Enter full name"
                      />
                    </div>

                    <div className="account-field-group">
                      <label className="account-field-label">Primary Mobile (Verified)</label>
                      <input
                        type="text"
                        className="account-field-input"
                        value={`+91 ${customer?.mobileNumber || ""}`}
                        disabled
                      />
                    </div>

                    <div className="account-field-group">
                      <label className="account-field-label">Email Address</label>
                      <input
                        type="email"
                        className="account-field-input"
                        value={profileForm.email}
                        onChange={(e) =>
                          setProfileForm({ ...profileForm, email: e.target.value })
                        }
                        placeholder="Enter email address"
                      />
                    </div>

                    <div className="account-field-group">
                      <label className="account-field-label">Alternate Phone Number</label>
                      <input
                        type="tel"
                        maxLength={10}
                        className="account-field-input"
                        value={profileForm.alternateMobile}
                        onChange={(e) =>
                          setProfileForm({
                            ...profileForm,
                            alternateMobile: e.target.value.replace(/\D/g, ""),
                          })
                        }
                        placeholder="Optional alternate mobile"
                      />
                    </div>
                  </div>

                  <button type="submit" className="account-btn-save" style={{ marginTop: "16px" }}>
                    Save Changes
                  </button>
                </form>
              </div>
            )}

            {/* 2. Orders Tab */}
            {activeTab === "orders" && (
              <div>
                <h2 className="content-section-title">Order History</h2>
                {orders.length === 0 ? (
                  <div className="empty-account-state">
                    <FaBoxOpen className="empty-account-icon" />
                    <p>You haven't placed any orders yet.</p>
                    <Link to="/" className="account-btn-save" style={{ display: "inline-block", textDecoration: "none", marginTop: "10px" }}>
                      Start Shopping
                    </Link>
                  </div>
                ) : (
                  <div className="orders-table-wrapper">
                    <table className="account-orders-table">
                      <thead>
                        <tr>
                          <th>Order ID</th>
                          <th>Date</th>
                          <th>Items</th>
                          <th>Total Amount</th>
                          <th>Status</th>
                        </tr>
                      </thead>
                      <tbody>
                        {orders.map((order) => (
                          <tr key={order._id}>
                            <td>
                              <strong>#{order.orderId || order._id.slice(-6)}</strong>
                            </td>
                            <td>{new Date(order.createdAt).toLocaleDateString("en-IN")}</td>
                            <td>{order.products?.length || 1} Item(s)</td>
                            <td>₹{Number(order.totalAmount || 0).toLocaleString("en-IN")}</td>
                            <td>
                              <span className={`order-badge ${(order.orderStatus || "pending").toLowerCase()}`}>
                                {order.orderStatus || "Pending"}
                              </span>
                            </td>
                          </tr>
                        ))}
                      </tbody>
                    </table>
                  </div>
                )}
              </div>
            )}

            {/* 3. Addresses Tab */}
            {activeTab === "addresses" && (
              <div>
                <div className="content-section-title">
                  <span>Saved Addresses</span>
                  <button
                    className="account-btn-save"
                    onClick={() => setShowAddressForm(!showAddressForm)}
                    style={{ fontSize: "12px", padding: "6px 12px" }}
                  >
                    <FaPlus style={{ marginRight: "4px" }} /> {showAddressForm ? "Cancel" : "Add Address"}
                  </button>
                </div>

                {showAddressForm && (
                  <form onSubmit={handleAddAddress} style={{ background: "#f8fafc", padding: "16px", borderRadius: "8px", marginBottom: "20px" }}>
                    <h3 style={{ fontSize: "15px", marginBottom: "14px" }}>New Address Details</h3>
                    <div className="account-form-grid">
                      <div className="account-field-group">
                        <label className="account-field-label">Full Name *</label>
                        <input
                          type="text"
                          required
                          className="account-field-input"
                          value={newAddress.fullName}
                          onChange={(e) => setNewAddress({ ...newAddress, fullName: e.target.value })}
                        />
                      </div>
                      <div className="account-field-group">
                        <label className="account-field-label">Mobile Number *</label>
                        <input
                          type="tel"
                          maxLength={10}
                          required
                          className="account-field-input"
                          value={newAddress.mobileNumber}
                          onChange={(e) => setNewAddress({ ...newAddress, mobileNumber: e.target.value.replace(/\D/g, "") })}
                        />
                      </div>
                      <div className="account-field-group full-width">
                        <label className="account-field-label">Address (House / Street / Area) *</label>
                        <input
                          type="text"
                          required
                          className="account-field-input"
                          value={newAddress.address}
                          onChange={(e) => setNewAddress({ ...newAddress, address: e.target.value })}
                        />
                      </div>
                      <div className="account-field-group">
                        <label className="account-field-label">Landmark</label>
                        <input
                          type="text"
                          className="account-field-input"
                          value={newAddress.landmark}
                          onChange={(e) => setNewAddress({ ...newAddress, landmark: e.target.value })}
                        />
                      </div>
                      <div className="account-field-group">
                        <label className="account-field-label">Pincode *</label>
                        <input
                          type="text"
                          maxLength={6}
                          required
                          className="account-field-input"
                          value={newAddress.pincode}
                          onChange={(e) => setNewAddress({ ...newAddress, pincode: e.target.value.replace(/\D/g, "") })}
                        />
                      </div>
                    </div>
                    <button type="submit" className="account-btn-save" style={{ marginTop: "10px" }}>
                      Save Address
                    </button>
                  </form>
                )}

                {addresses.length === 0 && !showAddressForm ? (
                  <div className="empty-account-state">
                    <FaMapMarkerAlt className="empty-account-icon" />
                    <p>No saved addresses yet.</p>
                  </div>
                ) : (
                  <div className="addresses-grid">
                    {addresses.map((addr) => (
                      <div className={`address-card ${addr.isDefault ? "is-default" : ""}`} key={addr._id}>
                        {addr.isDefault && <span className="default-address-tag">Default</span>}
                        <h4 className="address-card-name">{addr.fullName}</h4>
                        <p className="address-card-text">
                          {addr.address}
                          {addr.landmark ? `, Near ${addr.landmark}` : ""}
                          <br />
                          {addr.city}, {addr.state} - {addr.pincode}
                          <br />
                          <strong>Phone:</strong> {addr.mobileNumber}
                        </p>
                        <div className="address-card-actions">
                          <button
                            type="button"
                            className="address-action-btn delete-btn"
                            onClick={() => handleDeleteAddress(addr._id)}
                          >
                            <FaTrash style={{ marginRight: "4px" }} /> Delete
                          </button>
                        </div>
                      </div>
                    ))}
                  </div>
                )}
              </div>
            )}

            {/* 4. Wishlist Tab */}
            {activeTab === "wishlist" && (
              <div>
                <h2 className="content-section-title">My Wishlist</h2>
                {wishlist.length === 0 ? (
                  <div className="empty-account-state">
                    <FaHeart className="empty-account-icon" />
                    <p>Your wishlist is currently empty.</p>
                    <Link to="/" className="account-btn-save" style={{ display: "inline-block", textDecoration: "none", marginTop: "10px" }}>
                      Explore Products
                    </Link>
                  </div>
                ) : (
                  <div className="addresses-grid">
                    {wishlist.map((item) => (
                      <div className="address-card" key={item._id}>
                        <h4 className="address-card-name">{item.product?.productName}</h4>
                        <p className="address-card-text">
                          Price: ₹{item.product?.offerPrice?.toLocaleString("en-IN")}
                        </p>
                        <Link to={`/single-product/${item.product?._id}`} className="account-btn-save" style={{ display: "inline-block", textDecoration: "none", fontSize: "12px", padding: "6px 12px" }}>
                          View Product
                        </Link>
                      </div>
                    ))}
                  </div>
                )}
              </div>
            )}
          </div>
        </div>
      </div>
    </div>
  );
};

export default MyAccount;
