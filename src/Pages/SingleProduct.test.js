import React from "react";
import { render, screen, fireEvent, waitFor } from "@testing-library/react";
import "@testing-library/jest-dom";
import { MemoryRouter, Route, Routes } from "react-router-dom";
import axios from "axios";
import AppContext, { Context } from "../common/Context";
import BackButton from "../common/BackButton";
import ProductCard from "../common/ProductCard";
import SingleProduct from "./SingleProduct";

jest.mock("axios", () => ({
  __esModule: true,
  default: {
    get: jest.fn(),
    post: jest.fn(),
    delete: jest.fn(),
  },
}));

jest.mock("sweetalert2", () => ({
  __esModule: true,
  default: {
    fire: jest.fn(() => Promise.resolve({ isConfirmed: true })),
  },
}));

const CartInspector = () => {
  const { cartItems, cartSubTotal } = React.useContext(Context);
  return (
    <div data-testid="cart-inspector">
      <span data-testid="cart-count">{cartItems.length}</span>
      <span data-testid="cart-subtotal">{cartSubTotal}</span>
    </div>
  );
};

describe("SingleProduct variant selection and dynamic pricing", () => {
  beforeEach(() => {
    localStorage.clear();
    jest.clearAllMocks();
    window.scrollTo = jest.fn();
  });

  it("switches perfume ml variants dynamically, disables out-of-stock 50ml, updates total, and adds distinct variants to cart", async () => {
    const mazharia = {
      _id: "perf-mazharia",
      productId: "TM_PERF_1368",
      productCategory: "PERFUMES",
      productType: "Perfume",
      productBrand: "Afnan",
      productName: "Zimaya Mazharia",
      availableStockQty: 46,
      mrp: 1699,
      offerPrice: 1699,
      description: "Gender: female. Bulk volume remaining: 46 ml.",
      imageURL: ["/uploads/products/test.jpg"],
      variants: [
        { variantId: "VAR_2ML", label: "2ml", attributes: { size: "2ml" }, price: 99, mrp: 99, stock: 23, enabled: true },
        { variantId: "VAR_6ML", label: "6ml", attributes: { size: "6ml" }, price: 120, mrp: 120, stock: 7, enabled: true },
        { variantId: "VAR_8ML", label: "8ml", attributes: { size: "8ml" }, price: 150, mrp: 150, stock: 5, enabled: true },
        { variantId: "VAR_30ML", label: "30ml", attributes: { size: "30ml" }, price: 599, mrp: 599, stock: 1, enabled: true },
        { variantId: "VAR_50ML", label: "50ml", attributes: { size: "50ml" }, price: 999, mrp: 999, stock: 0, enabled: true },
      ],
    };

    axios.get.mockImplementation((url) => {
      if (url.includes("/product/getoneproduct/")) {
        return Promise.resolve({ data: { getOneProduct: mazharia } });
      }
      if (url.includes("/product/approved")) {
        return Promise.resolve({ data: { products: [mazharia] } });
      }
      return Promise.resolve({ data: {} });
    });

    render(
      <MemoryRouter initialEntries={["/single-product/perf-mazharia"]}>
        <AppContext>
          <Routes>
            <Route
              path="/single-product/:id"
              element={
                <>
                  <SingleProduct />
                  <CartInspector />
                </>
              }
            />
          </Routes>
        </AppContext>
      </MemoryRouter>
    );

    // Default variant 2ml selected -> ₹99
    await waitFor(() => {
      expect(screen.getByTestId("single-product-price")).toHaveTextContent("₹99");
    });

    // 50ml should be disabled and show Out of Stock
    const btn50 = screen.getByRole("button", { name: /50ml/i });
    expect(btn50).toBeDisabled();
    expect(btn50).toHaveTextContent(/Out of Stock/i);

    // Select 30ml -> ₹599
    fireEvent.click(screen.getByRole("button", { name: /30ml/i }));
    expect(screen.getByTestId("single-product-price")).toHaveTextContent("₹599");

    // Select 6ml -> ₹120 and add qty 2 -> Total ₹240
    fireEvent.click(screen.getByRole("button", { name: /6ml/i }));
    expect(screen.getByTestId("single-product-price")).toHaveTextContent("₹120");

    // Increase quantity to 2 via '+' button (inside qty-counter-group)
    const addCartBtn = screen.getByRole("button", { name: "Add to Cart" });
    const qtyButtons = document.querySelectorAll(".qty-btn");
    fireEvent.click(qtyButtons[1]);

    expect(screen.getByTestId("single-product-total")).toHaveTextContent("₹240");

    // Add 6ml (qty 2) to cart
    fireEvent.click(addCartBtn);
    expect(screen.getByTestId("cart-count")).toHaveTextContent("1");
    expect(screen.getByTestId("cart-subtotal")).toHaveTextContent("240");

    // Switch to 2ml (qty stays 2 since 2ml has 23 stock -> Total ₹198), decrement to 1 -> Total ₹99
    fireEvent.click(screen.getByRole("button", { name: /2ml/i }));
    expect(screen.getByTestId("single-product-total")).toHaveTextContent("₹198");
    fireEvent.click(qtyButtons[0]);
    expect(screen.getByTestId("single-product-total")).toHaveTextContent("₹99");

    // Add 2ml (qty 1) to cart -> separate cart line (2 items total, ₹339 subtotal)
    fireEvent.click(screen.getByRole("button", { name: "Add to Cart" }));

    expect(screen.getByTestId("cart-count")).toHaveTextContent("2");
    expect(screen.getByTestId("cart-subtotal")).toHaveTextContent("339");
  });

  it("renders clothing size and colour attribute groups with dynamic pricing", async () => {
    const shirt = {
      _id: "cloth-shirt-1",
      productId: "TM_CLOTH_01",
      productCategory: "CLOTHES",
      productType: "Shirt",
      productBrand: "TestWear",
      productName: "Classic Casual Shirt",
      availableStockQty: 6,
      mrp: 1299,
      offerPrice: 799,
      description: "Pure cotton shirt",
      imageURL: ["/uploads/products/shirt.jpg"],
      variants: [
        { variantId: "V_M_BLK", label: "M / Black", attributes: { size: "M", color: "Black" }, price: 799, mrp: 1299, stock: 4, enabled: true },
        { variantId: "V_L_BLU", label: "L / Blue", attributes: { size: "L", color: "Blue" }, price: 899, mrp: 1399, stock: 2, enabled: true },
      ],
    };

    axios.get.mockImplementation((url) => {
      if (url.includes("/product/getoneproduct/")) {
        return Promise.resolve({ data: { getOneProduct: shirt } });
      }
      if (url.includes("/product/approved")) {
        return Promise.resolve({ data: { products: [shirt] } });
      }
      return Promise.resolve({ data: {} });
    });

    render(
      <MemoryRouter initialEntries={["/category/CLOTHES", "/single-product/cloth-shirt-1"]} initialIndex={1}>
        <AppContext>
          <BackButton />
          <Routes>
            <Route path="/category/CLOTHES" element={<div data-testid="prev-category-page">Previous Page</div>} />
            <Route path="/single-product/:id" element={<SingleProduct />} />
          </Routes>
        </AppContext>
      </MemoryRouter>
    );

    await waitFor(() => {
      expect(screen.getByTestId("single-product-price")).toHaveTextContent("₹799");
    });

    expect(screen.getByText(/Select Size:/i)).toBeInTheDocument();
    expect(screen.getByText(/Select Colour:/i)).toBeInTheDocument();

    fireEvent.click(screen.getByRole("button", { name: /^Blue$/i }));
    expect(screen.getByTestId("single-product-price")).toHaveTextContent("₹899");

    // Clicking Back button returns to the previous route
    fireEvent.click(screen.getByRole("button", { name: /go back to previous page/i }));
    await waitFor(() => {
      expect(screen.getByTestId("prev-category-page")).toBeInTheDocument();
    });
  });

  it("navigates via ProductCard Link once and returns to previous page on a single Back click", async () => {
    const sampleProd = {
      _id: "perf-zumar",
      productId: "TM_PERF_1370",
      productCategory: "PERFUMES",
      productType: "Perfume",
      productBrand: "Ahmed Al Maghribi",
      productName: "Zumar",
      availableStockQty: 36,
      mrp: 8999,
      offerPrice: 8999,
      description: "Perfume Zumar",
      imageURL: ["/uploads/products/zumar.jpg"],
      variants: [
        { variantId: "VAR_2ML", label: "2ml", attributes: { size: "2ml" }, price: 499, mrp: 499, stock: 18, enabled: true },
      ],
    };

    axios.get.mockImplementation((url) => {
      if (url.includes("/product/getoneproduct/")) {
        return Promise.resolve({ data: { getOneProduct: sampleProd } });
      }
      if (url.includes("/product/approved")) {
        return Promise.resolve({ data: { products: [sampleProd] } });
      }
      return Promise.resolve({ data: {} });
    });

    render(
      <MemoryRouter initialEntries={["/", "/category/PERFUMES"]} initialIndex={1}>
        <AppContext>
          <BackButton />
          <Routes>
            <Route path="/" element={<div data-testid="home-view">Home Page</div>} />
            <Route
              path="/category/PERFUMES"
              element={
                <div data-testid="category-list-view">
                  <ProductCard product={sampleProd} index={0} />
                </div>
              }
            />
            <Route path="/single-product/:id" element={<SingleProduct />} />
          </Routes>
        </AppContext>
      </MemoryRouter>
    );

    // Category page itself displays Back button
    expect(screen.getByRole("button", { name: /go back to previous page/i })).toBeInTheDocument();

    // Click the product title link inside ProductCard
    fireEvent.click(screen.getByText("Zumar"));

    await waitFor(() => {
      expect(screen.getByTestId("single-product-price")).toHaveTextContent("₹499");
    });

    // Single click on Back returns to /category/PERFUMES, then another click returns to Home /
    fireEvent.click(screen.getByRole("button", { name: /go back to previous page/i }));

    await waitFor(() => {
      expect(screen.getByTestId("category-list-view")).toBeInTheDocument();
    });

    fireEvent.click(screen.getByRole("button", { name: /go back to previous page/i }));

    await waitFor(() => {
      expect(screen.getByTestId("home-view")).toBeInTheDocument();
    });

    // Home route hides Back button
    expect(screen.queryByRole("button", { name: /go back to previous page/i })).not.toBeInTheDocument();
  });
});
