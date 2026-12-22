import React from "react";
import { render, screen, fireEvent } from "@testing-library/react";
import "@testing-library/jest-dom";
import { MemoryRouter, Route, Routes } from "react-router-dom";
import ReturnRefundPolicy from "./ReturnRefundPolicy";

describe("ReturnRefundPolicy", () => {
  beforeEach(() => {
    window.scrollTo = jest.fn();
  });

  it("renders all policy sections A–J, table of contents, configurable values, and Back to Shopping link", () => {
    render(
      <MemoryRouter initialEntries={["/return-refund-policy"]}>
        <Routes>
          <Route path="/" element={<div data-testid="home-page">Home Store</div>} />
          <Route path="/return-refund-policy" element={<ReturnRefundPolicy />} />
        </Routes>
      </MemoryRouter>
    );

    expect(
      screen.getByRole("heading", { name: "Return & Refund Policy" })
    ).toBeInTheDocument();

    expect(screen.getByText(/Last Updated:/i)).toBeInTheDocument();
    expect(screen.getByText(/Table of Contents/i)).toBeInTheDocument();

    // Verify sections A through J render cleanly
    expect(screen.getByRole("heading", { name: "Introduction" })).toBeInTheDocument();
    expect(screen.getByRole("heading", { name: "Return Eligibility" })).toBeInTheDocument();
    expect(screen.getByRole("heading", { name: "Non-Returnable Products" })).toBeInTheDocument();
    expect(screen.getByRole("heading", { name: "Damaged, Defective or Wrong Products" })).toBeInTheDocument();
    expect(screen.getByRole("heading", { name: "Refund Policy" })).toBeInTheDocument();
    expect(screen.getByRole("heading", { name: "Order Cancellation" })).toBeInTheDocument();
    expect(screen.getByRole("heading", { name: "Replacement / Exchange" })).toBeInTheDocument();
    expect(screen.getByRole("heading", { name: "Shipping Charges" })).toBeInTheDocument();
    expect(screen.getByRole("heading", { name: "Refund Status & Support" })).toBeInTheDocument();
    expect(screen.getByRole("heading", { name: "Contact Us" })).toBeInTheDocument();

    // Verify configurable placeholders are preserved without fabricated contact info
    expect(screen.getByText("[Add official email]")).toBeInTheDocument();
    expect(screen.getByText("[Add official phone number]")).toBeInTheDocument();
    expect(screen.getByText("[Add business address]")).toBeInTheDocument();

    // Verify Back to Shopping navigates cleanly
    const backLinks = screen.getAllByRole("link", { name: /Back to Shopping/i });
    expect(backLinks.length).toBeGreaterThanOrEqual(1);
    fireEvent.click(backLinks[0]);
    expect(screen.getByTestId("home-page")).toBeInTheDocument();
  });

  it("supports custom policyConfig overrides", () => {
    render(
      <MemoryRouter initialEntries={["/return-refund-policy"]}>
        <ReturnRefundPolicy
          policyConfig={{
            returnWindowDays: 10,
            contactEmail: "help@example.com",
          }}
        />
      </MemoryRouter>
    );

    expect(screen.getAllByText(/10 days from/i).length).toBeGreaterThanOrEqual(1);
    expect(screen.getByText("help@example.com")).toBeInTheDocument();
  });
});
