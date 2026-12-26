import { createContext, useCallback, useEffect, useRef, useState } from "react";
import { useNavigate } from "react-router";
import axios from "axios";
import { ToastContainer, toast } from "react-toastify";
import "react-toastify/dist/ReactToastify.css";
// import swal from 'sweetalert';
import swal from "sweetalert";
import Swal from "sweetalert2";
import { Base_Url, customerWishlistAPI, getAllProductAPI } from "./Apis";
import {
  formatVariantSummary,
  getCartItemKey,
  getDefaultVariant,
  getEnabledVariants,
  getVariantPricing,
  getVariantStock,
} from "./variantUtils";

export const Context = createContext();

const readSavedWishlist = () => {
  try {
    const raw = JSON.parse(localStorage.getItem("customerWishlist") || "[]");
    if (!Array.isArray(raw)) return [];
    return Array.from(new Set(raw.filter(Boolean).map((id) => String(id))));
  } catch {
    return [];
  }
};

const AppContext = ({ children }) => {
  const initialCustomerDetail =
    JSON.parse(localStorage.getItem("customerDetail")) || {};

  const navigate = useNavigate();
  const [products, setProducts] = useState([]);
  const [productsLoading, setProductsLoading] = useState(true);
  const [categories, setCategories] = useState([]);
  const [wishlistIds, setWishlistIds] = useState(() => readSavedWishlist());
  const catalogPromiseRef = useRef(null);
  const catalogLoadedRef = useRef(false);
  const [ourProduct, setOurProduct] = useState([]);
  const [selectProductData, setSelectProductData] = useState(null);
  const [productSize, setProductSize] = useState("");

  const [customerDetail, setCustomerDetail] = useState(initialCustomerDetail);

  const [cartItems, setCartItems] = useState([]);
  const [cartCount, setCartCount] = useState(0);
  const [cartSubTotal, setCartSubTotal] = useState(0);
  const [totalSavedAmount, setTotalSavedAmount] = useState(0);
  const [cartGrandTotal, setCartGrandTotal] = useState(0);

  const [singleItems, setSingleItems] = useState({});
  const [singleSubTotal, setSingleSubTotal] = useState(0);
  const [singleSavedAmount, setSingleSavedAmount] = useState(0);
  const [singleProductSubTotal, setSingleProductSubTotal] = useState(0);
  const [singleGrandTotal, setSingleGrandTotal] = useState(0);

  const [quantity, setQuantity] = useState(1);

  const [cardDeliveryCharge, setCardDeliveryCharge] = useState(0);
  const [singleDeliveryCharge, setSingleDeliveryCharge] = useState(0);

  useEffect(() => {
    localStorage.setItem("customerDetail", JSON.stringify(customerDetail));
  }, [customerDetail]);

  // swal({
  //   title: "Are you sure?",
  //   text: "Are you sure that you want to leave this page?",
  //   icon: "warning",
  //   dangerMode: true,
  //   buttons: {
  //     cancel: true,
  //     confirm: true,
  //   },
  // })
  // .then((result) => {
  //   if (result) {
  //     // User clicked on confirm button
  //     swal("Deleted!", "Your imaginary file has been deleted!", "success");
  //   } else {
  //     // User clicked on cancel button or closed the modal
  //     // You can add any additional actions or leave it empty to simply close the alert
  //   }
  // });

  useEffect(() => {
    let subTotal = 0;
    let totalSavedAmount = 0;
    let cartCount = 0;

    cartItems.forEach((item) => {
      if (item && item.selectedSize) {
        const itemSubTotal =
          item.selectedSize.offerPrice * item.selectedSize.quantity;
        subTotal += itemSubTotal;
        totalSavedAmount +=
          (item.selectedSize.mrp - item.selectedSize.offerPrice) *
          item.selectedSize.quantity;
      } else if (item) {
        const itemSubTotal = item.offerPrice * item.quantity;
        subTotal += itemSubTotal;
        totalSavedAmount += (item.mrp - item.offerPrice) * item.quantity;
      }

      // Count the total number of items
      cartCount += item.quantity || 0;
    });

    // Add delivery charge if subTotal is less than 500
    const deliveryCharge = subTotal < 500 ? 30 : 0;
    const grandTotal = subTotal + deliveryCharge;

    setCartGrandTotal(grandTotal);
    setCardDeliveryCharge(deliveryCharge);
    setCartSubTotal(subTotal);
    setTotalSavedAmount(totalSavedAmount);
    setCartCount(cartCount);
  }, [cartItems]);

  const syncCartPricesWithCatalog = useCallback((latestProducts) => {
    if (!Array.isArray(latestProducts) || latestProducts.length === 0) return;

    const priceMap = new Map(latestProducts.map((p) => [p._id, p]));
    setCartItems((prev) => {
      if (!Array.isArray(prev) || prev.length === 0) return prev;
      let changed = false;
      const synced = prev.map((item) => {
        const fresh = priceMap.get(item._id);
        if (!fresh) return item;

        const itemVariantId = item.variantId || item.selectedVariant?.variantId;
        if (itemVariantId && Array.isArray(fresh.variants)) {
          const freshVariant = fresh.variants.find(
            (v) => v.variantId === itemVariantId
          );
          if (freshVariant) {
            const { offerPrice: vOffer, mrp: vMrp } = getVariantPricing(
              fresh,
              freshVariant
            );
            if (
              item.offerPrice !== vOffer ||
              item.mrp !== vMrp ||
              item.availableStockQty !== freshVariant.stock
            ) {
              changed = true;
              return {
                ...item,
                offerPrice: vOffer,
                mrp: vMrp,
                availableStockQty: freshVariant.stock,
                selectedVariant: freshVariant,
                variantLabel: freshVariant.label,
                variantAttributes: freshVariant.attributes,
              };
            }
            return item;
          }
        }

        if (
          item.offerPrice !== fresh.offerPrice ||
          item.mrp !== fresh.mrp ||
          item.tekiskyPrice !== fresh.tekiskyPrice
        ) {
          changed = true;
          return {
            ...item,
            offerPrice: fresh.offerPrice,
            mrp: fresh.mrp,
            tekiskyPrice: fresh.tekiskyPrice,
          };
        }
        return item;
      });
      if (changed) {
        localStorage.setItem("cartItems", JSON.stringify(synced));
      }
      return changed ? synced : prev;
    });
  }, []);

  const ensureApprovedProducts = useCallback(
    async (forceRefresh = false) => {
      if (!forceRefresh && catalogLoadedRef.current) {
        return products;
      }
      if (!forceRefresh && catalogPromiseRef.current) {
        return catalogPromiseRef.current;
      }

      const fetchPromise = axios
        .get(`${Base_Url}${getAllProductAPI}?view=catalog`)
        .then((res) => {
          const latestProducts = Array.isArray(res?.data?.products)
            ? res.data.products
            : [];
          const uniqueCategories = Array.from(
            new Set(
              latestProducts
                .map((product) => product?.productCategory)
                .filter((cat) => cat && cat !== "undefined" && cat !== "null")
            )
          );
          setProducts(latestProducts);
          setCategories(uniqueCategories);
          catalogLoadedRef.current = true;
          syncCartPricesWithCatalog(latestProducts);
          return latestProducts;
        })
        .catch(() => {
          return [];
        })
        .finally(() => {
          catalogPromiseRef.current = null;
          setProductsLoading(false);
        });

      catalogPromiseRef.current = fetchPromise;
      return fetchPromise;
    },
    [products, syncCartPricesWithCatalog]
  );

  useEffect(() => {
    const storedCartItems = localStorage.getItem("cartItems");
    if (storedCartItems) {
      setCartItems(JSON.parse(storedCartItems));
    }

    ensureApprovedProducts();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  // ...

  const handleAddToCart = (product, quantity = 1, variantOverride = null) => {
    if (!product) return;
    if (!selectProductData) {
      ourProduct.push(product._id);
    } else {
      ourProduct.push(selectProductData._id);
    }

    const explicitVariant =
      variantOverride && typeof variantOverride === "object" && variantOverride.variantId
        ? variantOverride
        : product.selectedVariant ||
          (getEnabledVariants(product).length > 0 ? getDefaultVariant(product) : null);

    const { offerPrice, mrp } = getVariantPricing(product, explicitVariant);
    const activeStock = getVariantStock(product, explicitVariant);
    const qtyToAdd = Math.max(1, Number(quantity) || 1);

    const targetKey = getCartItemKey({
      _id: product._id,
      productId: product.productId,
      selectedVariant: explicitVariant,
    });

    const index = cartItems.findIndex((item) => getCartItemKey(item) === targetKey);

    let updatedCartItems;
    if (index !== -1) {
      updatedCartItems = cartItems.map((existingItem, idx) => {
        if (idx !== index) return existingItem;
        const prevQty = Number(
          existingItem.selectedSize?.quantity ?? existingItem.quantity ?? 0
        );
        const nextQty =
          activeStock > 0 ? Math.min(prevQty + qtyToAdd, activeStock) : prevQty + qtyToAdd;

        if (existingItem.selectedSize) {
          return {
            ...existingItem,
            quantity: nextQty,
            selectedSize: { ...existingItem.selectedSize, quantity: nextQty },
          };
        }
        return {
          ...existingItem,
          offerPrice,
          mrp,
          availableStockQty: activeStock,
          quantity: nextQty,
        };
      });
    } else {
      const clampedQty = activeStock > 0 ? Math.min(qtyToAdd, activeStock) : qtyToAdd;
      const newItem = {
        ...product,
        offerPrice,
        mrp,
        availableStockQty: activeStock,
        quantity: clampedQty,
        ...(explicitVariant
          ? {
              variantId: explicitVariant.variantId,
              variantLabel: explicitVariant.label,
              variantAttributes: explicitVariant.attributes || {},
              selectedVariant: explicitVariant,
            }
          : {}),
      };
      updatedCartItems = [...cartItems, newItem];
    }

    setCartItems(updatedCartItems);
    localStorage.setItem("cartItems", JSON.stringify(updatedCartItems));

    const variantSuffix = explicitVariant
      ? ` (${formatVariantSummary(explicitVariant)})`
      : "";
    Swal.fire({
      position: "top-end",
      icon: "success",
      title: `${product?.productName}${variantSuffix} has been added to your cart`,
      showConfirmButton: false,
      timer: 1500,
    });
  };

  const handleAddToCartHome = (product, quantity) => {
    if (!selectProductData) {
      // Handle the case where selectProductData is not defined
      ourProduct.push(product?._id);
    } else {
      // Assuming ourProduct is defined somewhere in your code
      ourProduct.push(selectProductData._id);
    }

    let items = [...cartItems];
    let index = items.findIndex((p) => p.id === product._id);

    if (index !== -1) {
      if (Array.isArray(items[index].quantity)) {
        items[index].quantity += quantity;
      } else {
        items[index].quantity = [quantity];
      }
    } else {
      if (Array.isArray(product.quantity)) {
        product.quantity = quantity;
      } else {
        product.quantity = [quantity];
      }
      items = [...items, product];
    }

    localStorage.setItem("cartItems", JSON.stringify(items));

    Swal.fire({
      position: "top-end",
      icon: "success",
      title: `${product?.productName} has been added to your cart`,
      showConfirmButton: false,
      timer: 1500,
    }).toUpperCase();
    setCartItems(items);
    console.log("cartItems", cartItems);
  };

  const handleRemoveFromCart = (product, index) => {
    const targetKey = getCartItemKey(product);
    const updatedCartItems = cartItems.filter(
      (p) => getCartItemKey(p) !== targetKey
    );

    localStorage.setItem("cartItems", JSON.stringify(updatedCartItems));
    setCartItems(updatedCartItems);

    let updatedOurProduct = [...ourProduct];
    updatedOurProduct.splice(index, 1);

    if (updatedCartItems.length === 0) {
      updatedOurProduct = [];
    }

    setOurProduct(updatedOurProduct);
  };

  const handleBuyNow = (product) => {
    // setSingleItems(product)

    setSingleItems({
      ...singleItems,
      product: product,
    });
    navigate(`/single-product/${product?._id}`);
  };

  const handleSingleCheckout = (product) => {
    // setSingleItems(product)
    navigate(`/sp-payment-step`);
  };

  const handleCartProductQuantity = (type, product) => {
    const targetKey = getCartItemKey(product);
    setCartItems((prevItems) => {
      const nextItems = prevItems.map((item) => {
        if (getCartItemKey(item) !== targetKey) return item;

        const maxStock = getVariantStock(item, item.selectedVariant);

        if (item.selectedSize) {
          const curQty = Number(item.selectedSize.quantity || 1);
          let nextQty = curQty;
          if (type === "inc") {
            nextQty = maxStock > 0 ? Math.min(curQty + 1, maxStock) : curQty + 1;
          } else if (type === "dec" && curQty > 1) {
            nextQty = curQty - 1;
          }
          return {
            ...item,
            quantity: nextQty,
            selectedSize: { ...item.selectedSize, quantity: nextQty },
          };
        }

        const curQty = Number(item.quantity || 1);
        let nextQty = curQty;
        if (type === "inc") {
          nextQty = maxStock > 0 ? Math.min(curQty + 1, maxStock) : curQty + 1;
        } else if (type === "dec" && curQty > 1) {
          nextQty = curQty - 1;
        }
        return { ...item, quantity: nextQty };
      });
      localStorage.setItem("cartItems", JSON.stringify(nextItems));
      return nextItems;
    });
  };
  const handleSingleProductQuantity = (type, product) => {
    setSingleItems((prevItem) => {
      const newItem = { ...prevItem };
      const activeProduct = newItem.product || product;
      const maxStock = getVariantStock(activeProduct, newItem.selectedVariant);
      const currentQty =
        typeof newItem.quantity === "number" ? newItem.quantity : 1;

      if (type === "inc") {
        newItem.quantity =
          maxStock > 0 ? Math.min(currentQty + 1, maxStock) : currentQty + 1;
      } else if (type === "dec" && currentQty > 1) {
        newItem.quantity = currentQty - 1;
      }

      return newItem;
    });
  };

  const toggleWishlist = useCallback(async (productId) => {
    if (!productId) return false;
    const normalizedId = String(productId);
    let added = false;

    setWishlistIds((prev) => {
      const exists = prev.includes(normalizedId);
      const next = exists
        ? prev.filter((id) => id !== normalizedId)
        : [...prev, normalizedId];
      added = !exists;
      try {
        localStorage.setItem("customerWishlist", JSON.stringify(next));
      } catch {
        // Ignore storage quota errors
      }
      return next;
    });

    const customerToken = localStorage.getItem("customerToken");
    if (customerToken) {
      try {
        if (added) {
          await axios.post(
            `${Base_Url}${customerWishlistAPI}`,
            { productId: normalizedId },
            { headers: { Authorization: `Bearer ${customerToken}` } }
          );
        } else {
          await axios.delete(
            `${Base_Url}${customerWishlistAPI}/${normalizedId}`,
            { headers: { Authorization: `Bearer ${customerToken}` } }
          );
        }
      } catch (err) {
        console.warn("Wishlist sync notice:", err);
      }
    }

    return added;
  }, []);

  const clearWishlist = useCallback(() => {
    setWishlistIds([]);
    try {
      localStorage.setItem("customerWishlist", "[]");
    } catch {
      // Ignore storage errors
    }
  }, []);

  return (
    <Context.Provider
      value={{
        ourProduct,
        setOurProduct,
        quantity,
        setQuantity,
        productSize,
        setProductSize,
        selectProductData,
        setSelectProductData,
        toast,
        ToastContainer,
        products,
        setProducts,
        productsLoading,
        ensureApprovedProducts,
        categories,
        setCategories,
        wishlistIds,
        wishlistCount: wishlistIds.length,
        toggleWishlist,
        clearWishlist,
        singleItems,
        setSingleItems,
        cartItems,
        setCartItems,
        cartCount,
        setCartCount,
        cartSubTotal,
        setCartSubTotal,
        handleAddToCart,
        handleAddToCartHome,
        handleRemoveFromCart,
        handleCartProductQuantity,
        setSingleProductSubTotal,
        singleProductSubTotal,
        handleBuyNow,
        handleSingleProductQuantity,
        totalSavedAmount,
        handleSingleCheckout,
        singleSubTotal,
        setSingleSubTotal,
        setSingleSavedAmount,
        singleSavedAmount,
        cartGrandTotal,
        singleGrandTotal,
        setSingleGrandTotal,
        cardDeliveryCharge,
        singleDeliveryCharge,
        setSingleDeliveryCharge,
        setCustomerDetail,
        customerDetail,
        swal,
        Swal,
      }}
    >
      {children}
    </Context.Provider>
  );
};

export default AppContext;
