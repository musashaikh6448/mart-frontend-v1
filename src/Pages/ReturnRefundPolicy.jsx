import React, { useEffect, useState } from "react";
import { Link, useLocation } from "react-router-dom";
import {
  LuAlertTriangle,
  LuArrowLeft,
  LuCheckCircle2,
  LuChevronRight,
  LuClock,
  LuFileText,
  LuHelpCircle,
  LuInfo,
  LuMail,
  LuMapPin,
  LuPackageX,
  LuPhone,
  LuRefreshCw,
  LuRotateCcw,
  LuShieldCheck,
  LuTruck,
  LuWallet,
  LuXCircle,
} from "react-icons/lu";
import "../Assets/Styles/ReturnRefundPolicy.css";

export const DEFAULT_POLICY_CONFIG = {
  brandName: "Tekisky Mart",
  websiteUrl: "https://mart-frontend-v1.vercel.app/",
  lastUpdated: "December 22, 2026",
  returnWindowDays: 7,
  issueReportWindowHours: 48,
  refundProcessingTimeline: "5–7 business days",
  contactEmail: "[Add official email]",
  contactPhone: "[Add official phone number]",
  businessAddress: "[Add business address]",
  supportHours: "[Add support hours]",
};

const POLICY_SECTIONS = [
  { id: "introduction", code: "A", title: "Introduction", icon: LuFileText },
  { id: "return-eligibility", code: "B", title: "Return Eligibility", icon: LuRotateCcw },
  { id: "non-returnable-products", code: "C", title: "Non-Returnable Products", icon: LuPackageX },
  { id: "damaged-wrong-products", code: "D", title: "Damaged, Defective or Wrong Products", icon: LuAlertTriangle },
  { id: "refund-policy", code: "E", title: "Refund Policy", icon: LuWallet },
  { id: "order-cancellation", code: "F", title: "Order Cancellation", icon: LuXCircle },
  { id: "replacement-exchange", code: "G", title: "Replacement / Exchange", icon: LuRefreshCw },
  { id: "shipping-charges", code: "H", title: "Shipping Charges", icon: LuTruck },
  { id: "refund-status-support", code: "I", title: "Refund Status & Support", icon: LuShieldCheck },
  { id: "contact-us", code: "J", title: "Contact Us", icon: LuMail },
];

const ReturnRefundPolicy = ({ policyConfig = {} }) => {
  const config = { ...DEFAULT_POLICY_CONFIG, ...policyConfig };
  const location = useLocation();
  const [activeSectionId, setActiveSectionId] = useState("introduction");

  useEffect(() => {
    window.scrollTo(0, 0);
  }, [location.pathname]);

  const handleTocClick = (e, sectionId) => {
    e.preventDefault();
    setActiveSectionId(sectionId);
    const target = document.getElementById(sectionId);
    if (target && typeof target.scrollIntoView === "function") {
      target.scrollIntoView({ behavior: "smooth", block: "start" });
    }
  };

  return (
    <div className="policy-page-shell">
      <div className="policy-page-container">
        {/* Page Heading Card */}
        <header className="policy-hero-card">
          <div className="policy-hero-top-row">
            <Link to="/" className="policy-back-shopping-btn">
              <LuArrowLeft className="policy-btn-icon" aria-hidden="true" />
              <span>Back to Shopping</span>
            </Link>

            <span className="policy-updated-badge">
              <LuClock className="policy-badge-icon" aria-hidden="true" />
              <span>Last Updated: {config.lastUpdated}</span>
            </span>
          </div>

          <h1 className="policy-main-heading">Return &amp; Refund Policy</h1>
          <p className="policy-hero-summary">
            Review the applicable return, replacement, cancellation, and refund
            guidelines for orders placed on {config.brandName} (
            <a
              href={config.websiteUrl}
              target="_blank"
              rel="noreferrer"
              className="policy-inline-link"
            >
              {config.websiteUrl}
            </a>
            ). Specific timelines and eligibility rules below remain
            configurable based on product category and official store confirmation.
          </p>
        </header>

        {/* Highlighted Conditions Banner */}
        <section
          className="policy-callout-box"
          aria-label="Important return conditions"
        >
          <div className="policy-callout-icon-wrap" aria-hidden="true">
            <LuInfo className="policy-callout-icon" />
          </div>
          <div className="policy-callout-content">
            <h2 className="policy-callout-title">Key Return Conditions at a Glance</h2>
            <ul className="policy-callout-list">
              <li>
                <LuCheckCircle2 className="policy-check-icon" aria-hidden="true" />
                <span>
                  Standard return request window (configurable):{" "}
                  <strong>{config.returnWindowDays} days from delivery</strong>.
                </span>
              </li>
              <li>
                <LuCheckCircle2 className="policy-check-icon" aria-hidden="true" />
                <span>
                  Returned items must include{" "}
                  <strong>original packaging, tags, accessories, and invoice</strong>{" "}
                  where applicable.
                </span>
              </li>
              <li>
                <LuCheckCircle2 className="policy-check-icon" aria-hidden="true" />
                <span>
                  Approved refunds are typically processed within{" "}
                  <strong>{config.refundProcessingTimeline}</strong> after
                  inspection, subject to payment provider timelines.
                </span>
              </li>
            </ul>
          </div>
        </section>

        {/* Main Content Grid: Sticky TOC + Policy Sections */}
        <div className="policy-layout-grid">
          <aside className="policy-toc-column" aria-label="Table of contents">
            <nav className="policy-toc-card">
              <h2 className="policy-toc-heading">Table of Contents</h2>
              <ul className="policy-toc-list">
                {POLICY_SECTIONS.map((sec) => {
                  const IconComponent = sec.icon;
                  const isActive = activeSectionId === sec.id;
                  return (
                    <li key={sec.id}>
                      <a
                        href={`#${sec.id}`}
                        onClick={(e) => handleTocClick(e, sec.id)}
                        className={`policy-toc-link ${isActive ? "active" : ""}`}
                      >
                        <span className="policy-toc-link-left">
                          <IconComponent
                            className="policy-toc-item-icon"
                            aria-hidden="true"
                          />
                          <span>
                            {sec.code}. {sec.title}
                          </span>
                        </span>
                        <LuChevronRight
                          className="policy-toc-arrow"
                          aria-hidden="true"
                        />
                      </a>
                    </li>
                  );
                })}
              </ul>
            </nav>
          </aside>

          <main className="policy-sections-stack">
            {/* A. Introduction */}
            <section id="introduction" className="policy-section-card">
              <div className="policy-section-header">
                <span className="policy-section-icon-box" aria-hidden="true">
                  <LuFileText />
                </span>
                <div>
                  <span className="policy-section-code">Section A</span>
                  <h2 className="policy-section-title">Introduction</h2>
                </div>
              </div>
              <p className="policy-body-text">
                This Return &amp; Refund Policy outlines how customers can
                request returns, replacements, cancellations, and refunds for
                purchases made through {config.brandName} ({config.websiteUrl}).
              </p>
              <p className="policy-body-text">
                Our goal is to provide transparent post-purchase guidelines so
                every order issue is reviewed fairly and consistently.
                Eligibility periods, category restrictions, and processing
                timelines noted on this page are maintained as configurable store
                parameters and apply subject to product category and order
                verification.
              </p>
            </section>

            {/* B. Return Eligibility */}
            <section id="return-eligibility" className="policy-section-card">
              <div className="policy-section-header">
                <span className="policy-section-icon-box" aria-hidden="true">
                  <LuRotateCcw />
                </span>
                <div>
                  <span className="policy-section-code">Section B</span>
                  <h2 className="policy-section-title">Return Eligibility</h2>
                </div>
              </div>
              <p className="policy-body-text">
                Customers may submit a return request within a configurable
                window of <strong>{config.returnWindowDays} days from the date of delivery</strong>,
                provided the item meets all applicable return criteria:
              </p>
              <ul className="policy-bullet-list">
                <li>
                  The product is unused, unworn, unwashed, and in the same
                  condition in which it was delivered.
                </li>
                <li>
                  All original packaging, brand boxes, price tags, barcode
                  labels, seals, manuals, and included accessories are intact.
                </li>
                <li>
                  The original purchase invoice or valid order confirmation
                  details are available for verification.
                </li>
                <li>
                  The item does not fall under non-returnable categories unless
                  received damaged, defective, or incorrect.
                </li>
              </ul>
            </section>

            {/* C. Non-Returnable Products */}
            <section id="non-returnable-products" className="policy-section-card">
              <div className="policy-section-header">
                <span className="policy-section-icon-box" aria-hidden="true">
                  <LuPackageX />
                </span>
                <div>
                  <span className="policy-section-code">Section C</span>
                  <h2 className="policy-section-title">Non-Returnable Products</h2>
                </div>
              </div>
              <p className="policy-body-text">
                Certain items are not eligible for general return once delivered
                due to hygiene, safety, perishability, or customization reasons:
              </p>
              <ul className="policy-bullet-list">
                <li>
                  Products that have been opened, used, tampered with, or
                  damaged after delivery due to customer misuse or improper
                  storage.
                </li>
                <li>
                  Perishable goods and consumables (such as dates, dry fruits,
                  homemade snacks, and grocery items) where seals are broken.
                </li>
                <li>
                  Hygiene-sensitive and personal care items (such as unsealed
                  perfumes, decants, cosmetics, or inner/personal care products).
                </li>
                <li>
                  Customized, made-to-order, or items explicitly marked as
                  non-returnable at the time of purchase.
                </li>
              </ul>
              <div className="policy-note-strip">
                <strong>Exception:</strong> If any non-returnable product
                arrives physically damaged, defective, expired, or different from
                what you ordered, it remains eligible for review and resolution
                under Section D.
              </div>
            </section>

            {/* D. Damaged, Defective or Wrong Products */}
            <section id="damaged-wrong-products" className="policy-section-card">
              <div className="policy-section-header">
                <span className="policy-section-icon-box" aria-hidden="true">
                  <LuAlertTriangle />
                </span>
                <div>
                  <span className="policy-section-code">Section D</span>
                  <h2 className="policy-section-title">
                    Damaged, Defective or Wrong Products
                  </h2>
                </div>
              </div>
              <p className="policy-body-text">
                If you receive a damaged, defective, incomplete, or incorrect
                product, please report the issue promptly (recommended within{" "}
                <strong>{config.issueReportWindowHours} hours</strong> of
                delivery) before using the item:
              </p>
              <ul className="policy-bullet-list">
                <li>
                  Share your <strong>Order ID</strong> along with clear
                  photographs or a brief video showing the outer package, invoice
                  label, and the issue with the product.
                </li>
                <li>
                  Our support team will review your submitted evidence and verify
                  the discrepancy against dispatch records.
                </li>
                <li>
                  Once verified, {config.brandName} will arrange a replacement,
                  exchange, or refund depending on stock availability and
                  product category.
                </li>
              </ul>
            </section>

            {/* E. Refund Policy */}
            <section id="refund-policy" className="policy-section-card">
              <div className="policy-section-header">
                <span className="policy-section-icon-box" aria-hidden="true">
                  <LuWallet />
                </span>
                <div>
                  <span className="policy-section-code">Section E</span>
                  <h2 className="policy-section-title">Refund Policy</h2>
                </div>
              </div>
              <p className="policy-body-text">
                Refunds are initiated only after the returned item passes
                pickup/quality inspection and approval by our verification team.
              </p>
              <div className="policy-info-grid">
                <div className="policy-sub-card">
                  <h3>Prepaid Orders</h3>
                  <p>
                    Refunds for eligible prepaid orders are credited back to the
                    original payment method wherever supported by the payment
                    gateway.
                  </p>
                </div>
                <div className="policy-sub-card">
                  <h3>Cash on Delivery (COD) Orders</h3>
                  <p>
                    Refunds for eligible COD orders are processed via bank
                    transfer or supported UPI details verified directly with the
                    customer after return approval.
                  </p>
                </div>
              </div>
              <p className="policy-body-text policy-spaced-top">
                Estimated processing period: approximately{" "}
                <strong>{config.refundProcessingTimeline}</strong> after refund
                approval. Actual credit time may vary depending on your bank or
                payment provider timelines.
              </p>
            </section>

            {/* F. Order Cancellation */}
            <section id="order-cancellation" className="policy-section-card">
              <div className="policy-section-header">
                <span className="policy-section-icon-box" aria-hidden="true">
                  <LuXCircle />
                </span>
                <div>
                  <span className="policy-section-code">Section F</span>
                  <h2 className="policy-section-title">Order Cancellation</h2>
                </div>
              </div>
              <ul className="policy-bullet-list">
                <li>
                  <strong>Before Dispatch:</strong> Customers may request an
                  order cancellation by contacting support with their Order ID
                  prior to shipment dispatch.
                </li>
                <li>
                  <strong>After Dispatch:</strong> Once an order has been
                  dispatched or is out for delivery, direct cancellation may not
                  be available; customers may refuse delivery or initiate an
                  eligible return after delivery where applicable.
                </li>
                <li>
                  <strong>Prepaid Cancellation Refunds:</strong> For eligible
                  cancelled prepaid orders, refunds are initiated back to the
                  original payment method within the standard configurable
                  processing timeline ({config.refundProcessingTimeline}), subject
                  to payment provider timelines.
                </li>
              </ul>
            </section>

            {/* G. Replacement / Exchange */}
            <section id="replacement-exchange" className="policy-section-card">
              <div className="policy-section-header">
                <span className="policy-section-icon-box" aria-hidden="true">
                  <LuRefreshCw />
                </span>
                <div>
                  <span className="policy-section-code">Section G</span>
                  <h2 className="policy-section-title">Replacement / Exchange</h2>
                </div>
              </div>
              <p className="policy-body-text">
                Eligible items (such as wrong size/variant delivered, damaged
                items, or defective products) may be requested for replacement or
                exchange within the configurable return window:
              </p>
              <ul className="policy-bullet-list">
                <li>
                  Replacements are subject to availability of the requested
                  variant, size, or product stock.
                </li>
                <li>
                  If an exact replacement is out of stock, customers may opt for
                  an eligible refund in accordance with Section E.
                </li>
                <li>
                  To request a replacement, contact customer support with your
                  Order ID, product details, preferred replacement option, and
                  supporting photographs where needed.
                </li>
              </ul>
            </section>

            {/* H. Shipping Charges */}
            <section id="shipping-charges" className="policy-section-card">
              <div className="policy-section-header">
                <span className="policy-section-icon-box" aria-hidden="true">
                  <LuTruck />
                </span>
                <div>
                  <span className="policy-section-code">Section H</span>
                  <h2 className="policy-section-title">Shipping Charges</h2>
                </div>
              </div>
              <ul className="policy-bullet-list">
                <li>
                  <strong>Covered by {config.brandName}:</strong> Return pickup
                  or shipping charges are covered when a return is verified due
                  to a damaged, defective, expired, or incorrectly delivered
                  product.
                </li>
                <li>
                  <strong>Customer Responsibility:</strong> For discretionary or
                  non-defective returns where pickup is not included,
                  applicable return shipping charges may be deducted or borne by
                  the customer as communicated prior to approval.
                </li>
                <li>
                  Original outbound delivery charges (if any) are handled based
                  on order eligibility and verification outcome.
                </li>
              </ul>
            </section>

            {/* I. Refund Status & Support */}
            <section id="refund-status-support" className="policy-section-card">
              <div className="policy-section-header">
                <span className="policy-section-icon-box" aria-hidden="true">
                  <LuShieldCheck />
                </span>
                <div>
                  <span className="policy-section-code">Section I</span>
                  <h2 className="policy-section-title">
                    Refund Status &amp; Support
                  </h2>
                </div>
              </div>
              <p className="policy-body-text">
                Customers can check the status of any active return,
                replacement, or approved refund by contacting customer support
                with their <strong>Order ID</strong> and registered mobile
                number. If a refund has been approved and exceeds the estimated{" "}
                <strong>{config.refundProcessingTimeline}</strong> window, our
                team can assist with transaction reference details for follow-up
                with your bank or payment provider.
              </p>
            </section>

            {/* J. Contact Us */}
            <section id="contact-us" className="policy-section-card">
              <div className="policy-section-header">
                <span className="policy-section-icon-box" aria-hidden="true">
                  <LuMail />
                </span>
                <div>
                  <span className="policy-section-code">Section J</span>
                  <h2 className="policy-section-title">Contact Us</h2>
                </div>
              </div>
              <p className="policy-body-text">
                For return requests, order cancellations, or refund inquiries,
                reach out using the official store contact details configured
                below:
              </p>

              <div className="policy-contact-grid">
                <div className="policy-contact-item">
                  <span className="policy-contact-icon" aria-hidden="true">
                    <LuMail />
                  </span>
                  <div>
                    <div className="policy-contact-label">Customer Support Email</div>
                    <div className="policy-contact-value">{config.contactEmail}</div>
                  </div>
                </div>

                <div className="policy-contact-item">
                  <span className="policy-contact-icon" aria-hidden="true">
                    <LuPhone />
                  </span>
                  <div>
                    <div className="policy-contact-label">Contact Number</div>
                    <div className="policy-contact-value">{config.contactPhone}</div>
                  </div>
                </div>

                <div className="policy-contact-item">
                  <span className="policy-contact-icon" aria-hidden="true">
                    <LuMapPin />
                  </span>
                  <div>
                    <div className="policy-contact-label">Business Address</div>
                    <div className="policy-contact-value">{config.businessAddress}</div>
                  </div>
                </div>
              </div>
            </section>

            {/* Bottom Need Help? Support Section */}
            <section className="policy-help-card" aria-label="Need help support">
              <div className="policy-help-left">
                <span className="policy-help-icon-box" aria-hidden="true">
                  <LuHelpCircle />
                </span>
                <div>
                  <h2 className="policy-help-title">Need Help With an Order?</h2>
                  <p className="policy-help-text">
                    Keep your Order ID ready and connect with our support team
                    or check your recent orders. Support hours:{" "}
                    {config.supportHours}
                  </p>
                </div>
              </div>

              <div className="policy-help-actions">
                <Link to="/customer-support" className="policy-btn-primary">
                  Contact Support
                </Link>
                <Link to="/my-account" className="policy-btn-secondary">
                  My Orders
                </Link>
                <Link to="/" className="policy-btn-secondary">
                  Back to Shopping
                </Link>
              </div>
            </section>
          </main>
        </div>
      </div>
    </div>
  );
};

export default ReturnRefundPolicy;
