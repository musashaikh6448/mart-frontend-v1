import React, { useState, useEffect, useCallback, useRef, useMemo } from "react";
import axios from "axios";
import Modal from "react-modal";
import "../Assets/Styles/AddProductForm.css";
import { MdCancel } from "react-icons/md";
import { useLocation, useNavigate, useParams } from "react-router-dom";
import Swal from "sweetalert2";
import { Button as BootstrapButton } from "react-bootstrap";
import { CiSearch } from "react-icons/ci";
import { HiOutlineClock } from "react-icons/hi";
import {
  FaCheckCircle,
  FaTimesCircle,
  FaFileExcel,
  FaDownload,
  FaUpload,
} from "react-icons/fa";
import * as XLSX from "xlsx";
import { Base_Url } from "../common/Apis";
import VariantManager from "../common/VariantManager";
import {
  getApprovalStatus,
  getApprovalStatusLabel,
  getBulkRowField,
  getDealOfDayLabel,
  matchesProductSearch,
  resolvePreviewRowImages,
} from "./productListUtils";

Modal.setAppElement("#root"); 

const ProductList = () => {
  const [loading, setLoading] = useState(true);
  console.log(loading);

  const userRole = localStorage.getItem("userRole");

  const { id } = useParams();
  const location = useLocation();
  const navigate = useNavigate();

  useEffect(() => {
    window.scrollTo(0, 0);
  }, [location.pathname, id]);

  const [products, setProducts] = useState([]);
  const [selectedProduct, setSelectedProduct] = useState(null);
  const [showModal, setShowModal] = useState(false);
  const [isEditing, setEditing] = useState(false);
  const [searchInput, setSearchInput] = useState(""); // New state for search input
  const [filterByCategory, setFilterByCategory] = useState(""); // Filter by product category
  const [filterByApproved, setFilterByApproved] = useState("");
  const [filterByDealOfDay, setFilterByDealOfDay] = useState("");

  // Bulk product import state
  const [showBulkModal, setShowBulkModal] = useState(false);
  const [bulkFile, setBulkFile] = useState(null);
  const [bulkImageFiles, setBulkImageFiles] = useState([]);
  const [parsedProducts, setParsedProducts] = useState([]);
  const [bulkUploading, setBulkUploading] = useState(false);
  const [bulkError, setBulkError] = useState("");
  const [statusUpdating, setStatusUpdating] = useState(false);
  const fileInputRef = useRef(null);
  const imageFilesInputRef = useRef(null);

  const [updatedProduct, setUpdatedProduct] = useState({
    productBrand: "",
    availableStockQty: 0,
    mrp: 0,
    tekiskyPrice: "",
    offerPrice: 0,
    packetweight: 0,
    unitOfMeasure: "",
    description: "",
    createdBy: "",
    productName: "",
    productType: "",
    productCategory: "",
    manufactureDate: "",
    expiryDate: "",
    sellerInformation: "",
    dealOfDay: false, 
    approved: false, 
    approvalStatus: "pending",
    imageURL: [], 
    size: "",
    color: "",
    material: "",
    variants: [],
  });

  useEffect(() => {
    if (!showModal) {
      setEditing(false); 
    }
  }, [showModal]);

  const handleTokenError = useCallback(() => {
    Swal.fire({
      icon: "warning",
      title: "Your session has expired.",
      text: "Please log in again to continue.",
      showCancelButton: true,
      confirmButtonColor: "#3085d6",
      cancelButtonColor: "#d33",
      confirmButtonText: "Login",
    }).then((result) => {
      if (result.isConfirmed) {
        // Navigate to login page
        navigate("/login");
      }
    });
  }, [navigate]);

  const fetchData = useCallback(async () => {
    try {
      let response = {};
      const token = localStorage.getItem("token");
      const currentUserRole = localStorage.getItem("userRole");
      const currentMobileNumber = localStorage.getItem("mobileNumber");
      if (currentUserRole === "superadmin") {
        response = await axios.get(
          `${Base_Url}/product/getproduct`,
          {
            headers: {
              Authorization: `${token}`,
            },
          }
        );
      } else {
        response = await axios.get(
          `${Base_Url}/product/mobile/${currentMobileNumber}`,
          {
            headers: {
              Authorization: `${token}`,
            },
          }
        );
      }
      console.log("response", response);
      setProducts(response.data.products || []);
      setLoading(false);
    } catch (error) {
      console.error("Error fetching data:", error);
      setLoading(false);
      if (
        error.response &&
        error.response.data &&
        error.response.data.error &&
        error.response.data.error === "Access denied. Invalid token."
      ) {
        // Handle expired or invalid token error
        handleTokenError();
      }
    }
  }, [handleTokenError]);

  useEffect(() => {
    fetchData();
  }, [fetchData]);

  const handleMoreInfo = (product) => {
    setSelectedProduct(product);

    setShowModal(true);
  };

  useEffect(() => {
    if (selectedProduct) {
      setUpdatedProduct({
        productBrand: selectedProduct.productBrand,
        availableStockQty: selectedProduct.availableStockQty,
        tekiskyPrice: selectedProduct.tekiskyPrice,
        mrp: selectedProduct.mrp,
        offerPrice: selectedProduct.offerPrice,
        packetweight: selectedProduct.packetweight,
        unitOfMeasure: selectedProduct.unitOfMeasure,
        size: selectedProduct.size,
        color: selectedProduct.color,
        material: selectedProduct.material,
        description: selectedProduct.description,
        createdBy: selectedProduct.createdBy,
        productName: selectedProduct.productName,
        productType: selectedProduct.productType,
        productCategory: selectedProduct.productCategory,
        manufactureDate: selectedProduct.manufactureDate,
        expiryDate: selectedProduct.expiryDate,
        sellerInformation: selectedProduct.sellerInformation,
        dealOfDay: Boolean(selectedProduct.dealOfDay),
        approved: Boolean(selectedProduct.approved),
        approvalStatus: getApprovalStatus(selectedProduct),
        imageURL: Array.isArray(selectedProduct.imageURL)
          ? selectedProduct.imageURL
          : [],
        variants: Array.isArray(selectedProduct.variants)
          ? selectedProduct.variants
          : [],
      });
    }
  }, [selectedProduct]);

  const handleImageChange = (e) => {
    const files = Array.from(e.target.files);
    const imageUrls = files.map((file) => URL.createObjectURL(file));
    setUpdatedProduct({
      ...updatedProduct,
      imageURL: [...updatedProduct.imageURL, ...imageUrls],
    });
  };

  const handleRemoveImage = (indexToRemove) => {
    const filteredImages = updatedProduct.imageURL.filter(
      (url, index) => index !== indexToRemove
    );
    setUpdatedProduct({ ...updatedProduct, imageURL: filteredImages });
  };

  const handleUpdate = async () => {
    try {
      setLoading(true);
      const token = localStorage.getItem("token");
      const response = await axios.put(
        `${Base_Url}/product/update/${selectedProduct?._id}`,
        updatedProduct,
        {
          headers: {
            Authorization: `${token}`,
          },
        }
      );

      const savedProduct = response?.data?.product || {
        ...selectedProduct,
        ...updatedProduct,
      };

      Swal.fire({
        icon: "success",
        title: "Success!",
        text: `${savedProduct?.productName || selectedProduct?.productName} has been updated successfully.`,
      });

      setShowModal(false);
      setProducts((prevProducts) =>
        prevProducts.map((product) =>
          product._id === selectedProduct?._id ? savedProduct : product
        )
      );
      setSelectedProduct(savedProduct);
      setEditing(false);
    } catch (error) {
      console.error("Error updating product:", error);
      const errorMsg =
        error?.response?.data?.message ||
        error?.response?.data?.error ||
        "Failed to update the product.";
      Swal.fire({
        icon: "error",
        title: "Update Failed",
        text: errorMsg,
      });
    } finally {
      setLoading(false);
    }
  };

  const handleApprovalAction = async (targetStatus) => {
    if (!selectedProduct?._id || statusUpdating) return;

    const isApprove = targetStatus === "approved";
    const result = await Swal.fire({
      title: isApprove ? "Approve Product?" : "Reject Product?",
      text: isApprove
        ? `Are you sure you want to approve "${selectedProduct.productName}"? It will become visible to customers.`
        : `Are you sure you want to reject "${selectedProduct.productName}"? It will be hidden from customers.`,
      icon: isApprove ? "question" : "warning",
      showCancelButton: true,
      confirmButtonColor: isApprove ? "#198754" : "#dc3545",
      cancelButtonColor: "#6c757d",
      confirmButtonText: isApprove ? "Yes, Approve" : "Yes, Reject",
    });

    if (!result.isConfirmed) return;

    try {
      setStatusUpdating(true);
      const token = localStorage.getItem("token");
      const response = await axios.patch(
        `${Base_Url}/product/${selectedProduct._id}/approval`,
        { approvalStatus: targetStatus },
        {
          headers: {
            Authorization: `${token}`,
          },
        }
      );

      const savedProduct = response?.data?.product || {
        ...selectedProduct,
        approvalStatus: targetStatus,
        approved: targetStatus === "approved",
      };

      setSelectedProduct(savedProduct);
      setProducts((prevProducts) =>
        prevProducts.map((product) =>
          product._id === savedProduct._id ? savedProduct : product
        )
      );

      Swal.fire({
        icon: "success",
        title: isApprove ? "Product Approved!" : "Product Rejected!",
        text:
          response?.data?.message ||
          `"${savedProduct.productName}" is now ${getApprovalStatusLabel(savedProduct)}.`,
        timer: 2000,
        showConfirmButton: false,
      });
    } catch (error) {
      console.error("Error updating approval status:", error);
      if (
        error?.response?.data?.error === "Access denied. Invalid token." ||
        error?.response?.status === 401
      ) {
        handleTokenError();
        return;
      }
      Swal.fire({
        icon: "error",
        title: "Action Failed",
        text:
          error?.response?.data?.message ||
          error?.response?.data?.error ||
          "Failed to update product approval status.",
      });
    } finally {
      setStatusUpdating(false);
    }
  };

  const handleDealOfDayToggle = async (nextDealState) => {
    if (!selectedProduct?._id || statusUpdating) return;

    const result = await Swal.fire({
      title: nextDealState
        ? "Enable Deal of the Day?"
        : "Disable Deal of the Day?",
      text: nextDealState
        ? `Mark "${selectedProduct.productName}" as an active Deal of the Day?`
        : `Remove "${selectedProduct.productName}" from Deal of the Day?`,
      icon: "question",
      showCancelButton: true,
      confirmButtonColor: nextDealState ? "#198754" : "#dc3545",
      cancelButtonColor: "#6c757d",
      confirmButtonText: nextDealState ? "Yes, Enable (ON)" : "Yes, Disable (OFF)",
    });

    if (!result.isConfirmed) return;

    try {
      setStatusUpdating(true);
      const token = localStorage.getItem("token");
      const response = await axios.patch(
        `${Base_Url}/product/${selectedProduct._id}/deal-of-day`,
        { dealOfDay: nextDealState },
        {
          headers: {
            Authorization: `${token}`,
          },
        }
      );

      const savedProduct = response?.data?.product || {
        ...selectedProduct,
        dealOfDay: nextDealState,
      };

      setSelectedProduct(savedProduct);
      setProducts((prevProducts) =>
        prevProducts.map((product) =>
          product._id === savedProduct._id ? savedProduct : product
        )
      );

      Swal.fire({
        icon: "success",
        title: nextDealState
          ? "Deal of the Day Enabled!"
          : "Deal of the Day Disabled!",
        text:
          response?.data?.message ||
          `Deal of the Day is now ${getDealOfDayLabel(savedProduct)}.`,
        timer: 2000,
        showConfirmButton: false,
      });
    } catch (error) {
      console.error("Error updating Deal of the Day:", error);
      if (
        error?.response?.data?.error === "Access denied. Invalid token." ||
        error?.response?.status === 401
      ) {
        handleTokenError();
        return;
      }
      Swal.fire({
        icon: "error",
        title: "Action Failed",
        text:
          error?.response?.data?.message ||
          error?.response?.data?.error ||
          "Failed to update Deal of the Day status.",
      });
    } finally {
      setStatusUpdating(false);
    }
  };

  const handleDelete = async () => {
    try {
      // Display SweetAlert confirmation dialog
      const result = await Swal.fire({
        title: `Are you sure you want to delete ${selectedProduct?.productName}?`,
        text: "You won't be able to revert this!",
        icon: "warning",
        showCancelButton: true,
        confirmButtonColor: "#d33",
        cancelButtonColor: "#3085d6",
        confirmButtonText: "Yes, delete it!",
      });

      // Check if the user confirmed deletion
      if (result.isConfirmed) {
        // Send a request to delete the product by ID
        try {
          const token = localStorage.getItem("token");
          await axios.get(
            `${Base_Url}/product/delete/${selectedProduct?._id}`,
            {
              headers: {
                Authorization: `${token}`,
              },
            }
          );
          // Handle success
        } catch (error) {
          console.error("Error deleting product:", error);
          // Handle error
        }

        // Display a success toast

        // Close the modal and refresh the product list
        setShowModal(false);
        setProducts(
          products.filter((product) => product._id !== selectedProduct?._id)
        );

        // Display SweetAlert to indicate successful deletion
        Swal.fire({
          title: "Product Deleted!",
          text: `${selectedProduct?.productName} has been deleted successfully.`,
          icon: "success",
          timer: 2000,
          timerProgressBar: true,
          didOpen: () => {
            Swal.showLoading();
          },
        });
      }
    } catch (error) {
      console.error("Error deleting product:", error);

      // Display an error toast if the deletion fails
      // toast.error("Failed to delete the product");
    }
  };

  const allCategories = useMemo(() => {
    const predefined = [
      "BABY & KIDS",
      "BOOKS",
      "CLOTHES",
      "COSMETIC",
      "CROCKERY",
      "DATES",
      "DISPOSABLE ITEM'S",
      "DRY FRUITS",
      "Electronics",
      "FOOTWEAR",
      "FURNITURE",
      "GIFT-ITEMS",
      "HOME & KITCHEN",
      "HOME DECORE",
      "HOMEMADE SNACKS",
      "JEWELLERY",
      "KIRANA DUKAAN",
      "LAPTOPS",
      "MOBILES",
      "OTHERS",
      "PERFUMES",
      "PLANTS",
      "SPORTS",
      "STATIONERY",
      "TOY'S",
      "WATCHES",
    ];

    const presentInProducts = (products || [])
      .map((p) => p?.productCategory)
      .filter((c) => typeof c === "string" && c.trim().length > 0)
      .map((c) => c.trim());

    const map = new Map();
    [...predefined, ...presentInProducts].forEach((cat) => {
      const key = cat.toLowerCase();
      if (!map.has(key)) {
        map.set(key, cat);
      }
    });

    return Array.from(map.values()).sort((a, b) => a.localeCompare(b));
  }, [products]);

  const filteredProducts = products.filter((product) =>
    matchesProductSearch(
      product,
      searchInput,
      filterByApproved,
      filterByDealOfDay,
      filterByCategory
    )
  );

  const exportToExcel = () => {
    try {
      // Create a new workbook
      const wb = XLSX.utils.book_new();

      // Filter out the 'productId', '_id', and 'imageURL' fields from the products data
      const filteredProducts = products.map(
        ({ productId, _id, imageURL, header, ...rest }) => rest
      );

      // Convert the filtered products data to a worksheet
      const ws = XLSX.utils.json_to_sheet(filteredProducts);

      // Add the worksheet to the workbook
      XLSX.utils.book_append_sheet(wb, ws, "Products");

      // Save the workbook as an Excel file
      XLSX.writeFile(wb, "products.xlsx");
    } catch (error) {
      console.error("Error exporting to Excel:", error);
      // Handle any errors during export
    }
  };

  const downloadSampleTemplate = () => {
    try {
      const sampleData = [
        {
          productId: "TM_ELEC_001",
          header: "Electronics",
          productCategory: "Electronics",
          otherCategory: "Audio",
          productName: "Sony WH-1000XM5 Wireless Headphones",
          productType: "Headphones",
          productBrand: "Sony",
          availableStockQty: 45,
          mrp: 29990,
          offerPrice: 24990,
          tekiskyPrice: "24990",
          packetweight: 250,
          unitOfMeasure: "g",
          description: "Industry-leading noise canceling headphones with crystal clear audio and 30-hour battery life.",
          createdBy: localStorage.getItem("mobileNumber") || "0000000000",
          imageURL: "https://images.unsplash.com/photo-1505740420928-5e560c06d30e",
          manufactureDate: "2024-01-10",
          expiryDate: "2029-01-10",
          sellerInformation: "Tekisky Head Office",
          approved: true,
          approvalStatus: "approved",
          dealOfDay: true,
          size: "",
          color: "Black",
          material: "Plastic/Leatherette",
        },
        {
          productId: "TM_CLOTH_002",
          header: "CLOTHES",
          productCategory: "CLOTHES",
          otherCategory: "Men Fashion",
          productName: "Men Slim Fit Cotton Casual Shirt",
          productType: "Shirt",
          productBrand: "Peter England",
          availableStockQty: 100,
          mrp: 1999,
          offerPrice: 999,
          tekiskyPrice: "999",
          packetweight: 300,
          unitOfMeasure: "Piece",
          description: "100% premium breathable cotton casual long sleeve shirt.",
          createdBy: localStorage.getItem("mobileNumber") || "0000000000",
          imageURL: "https://images.unsplash.com/photo-1596755094514-f87e34085b2c",
          manufactureDate: "2024-03-01",
          expiryDate: "2030-03-01",
          sellerInformation: "Tekisky Head Office",
          approved: true,
          approvalStatus: "approved",
          dealOfDay: false,
          size: "L",
          color: "Navy Blue",
          material: "100% Cotton",
        },
        {
          productId: "TM_DRYF_003",
          header: "DRY FRUITS",
          productCategory: "DRY FRUITS",
          otherCategory: "Almonds",
          productName: "Premium California Almonds",
          productType: "Dry Fruits",
          productBrand: "Nutraj",
          availableStockQty: 150,
          mrp: 1200,
          offerPrice: 899,
          tekiskyPrice: "899",
          packetweight: 500,
          unitOfMeasure: "gram",
          description: "Crispy, fresh, and high-energy natural California Badam.",
          createdBy: localStorage.getItem("mobileNumber") || "0000000000",
          imageURL: "https://images.unsplash.com/photo-1508061252966-f72fb9b07127",
          manufactureDate: "2024-06-01",
          expiryDate: "2025-06-01",
          sellerInformation: "Tekisky Head Office",
          approved: true,
          approvalStatus: "approved",
          dealOfDay: true,
          size: "",
          color: "Brown",
          material: "",
        },
      ];

      const wb = XLSX.utils.book_new();
      const ws = XLSX.utils.json_to_sheet(sampleData);
      const colWidths = Object.keys(sampleData[0]).map((key) => ({
        wch: Math.max(key.length, 18),
      }));
      ws["!cols"] = colWidths;
      XLSX.utils.book_append_sheet(wb, ws, "Products");
      XLSX.writeFile(wb, "tekisky_mart_products_template.xlsx");
    } catch (err) {
      console.error("Error generating sample excel template:", err);
    }
  };

  const previewImageLookup = useMemo(() => {
    if (!bulkImageFiles || bulkImageFiles.length === 0) return null;
    const byExactName = new Map();
    const byBaseName = new Map();
    const byProductId = new Map();

    bulkImageFiles.forEach((file) => {
      const url = URL.createObjectURL(file);
      const originalLower = (file.name || "").toLowerCase();
      const dotIdx = originalLower.lastIndexOf(".");
      const baseName = dotIdx > 0 ? originalLower.slice(0, dotIdx) : originalLower;

      byExactName.set(originalLower, url);
      if (!byBaseName.has(baseName)) {
        byBaseName.set(baseName, url);
      }

      const productIdCandidate = baseName
        .replace(/(?:[_-]\d+|\s*\(\d+\))$/, "")
        .trim();
      const candidates = Array.from(
        new Set([baseName, productIdCandidate].filter(Boolean))
      );
      candidates.forEach((candidate) => {
        const list = byProductId.get(candidate) || [];
        list.push(url);
        byProductId.set(candidate, list);
      });
    });

    return { byExactName, byBaseName, byProductId };
  }, [bulkImageFiles]);

  useEffect(() => {
    return () => {
      if (previewImageLookup?.byExactName) {
        previewImageLookup.byExactName.forEach((url) => URL.revokeObjectURL(url));
      }
    };
  }, [previewImageLookup]);

  const bulkImageStats = useMemo(() => {
    let valid = 0;
    let missing = 0;
    let invalid = 0;
    parsedProducts.forEach((row) => {
      const res = resolvePreviewRowImages(row, previewImageLookup);
      if (res.status === "valid") valid += 1;
      else if (res.status === "invalid") invalid += 1;
      else missing += 1;
    });
    return { valid, missing, invalid };
  }, [parsedProducts, previewImageLookup]);

  const resetBulkModalState = useCallback(() => {
    setShowBulkModal(false);
    setBulkFile(null);
    setBulkImageFiles([]);
    setParsedProducts([]);
    setBulkError("");
    if (fileInputRef.current) {
      fileInputRef.current.value = "";
    }
    if (imageFilesInputRef.current) {
      imageFilesInputRef.current.value = "";
    }
  }, []);

  const handleBulkFileChange = (e) => {
    const file = e.target.files[0];
    setBulkError("");
    if (!file) {
      setBulkFile(null);
      setParsedProducts([]);
      return;
    }

    setBulkFile(file);
    const reader = new FileReader();
    reader.onload = (evt) => {
      try {
        const bstr = evt.target.result;
        const wb = XLSX.read(bstr, { type: "binary" });
        const wsname = wb.SheetNames[0];
        const ws = wb.Sheets[wsname];
        const data = XLSX.utils.sheet_to_json(ws, { defval: "" });

        // Preserve hyperlinks on image columns if Excel cell displays text with a target URL
        if (ws["!ref"] && data.length > 0) {
          const range = XLSX.utils.decode_range(ws["!ref"]);
          const imageHeaders = {};
          const imageHeaderKeys = new Set([
            "imageurl", "imageurls", "image", "images", "productimage",
            "productimages", "img", "imgurl", "photo", "photos", "picture",
            "pictures", "imagefile", "imagefiles", "thumbnail",
          ]);
          for (let c = range.s.c; c <= range.e.c; c++) {
            const hCell = ws[XLSX.utils.encode_cell({ r: range.s.r, c })];
            if (hCell && hCell.v !== undefined) {
              const hName = String(hCell.v).trim();
              if (imageHeaderKeys.has(hName.toLowerCase().replace(/[^a-z0-9]/g, ""))) {
                imageHeaders[c] = hName;
              }
            }
          }
          for (let r = range.s.r + 1; r <= range.e.r; r++) {
            const idx = r - (range.s.r + 1);
            if (idx >= data.length) break;
            Object.entries(imageHeaders).forEach(([cStr, hName]) => {
              const cell = ws[XLSX.utils.encode_cell({ r, c: Number(cStr) })];
              if (cell?.l?.Target && !/^https?:\/\//i.test(String(data[idx][hName] || ""))) {
                data[idx][hName] = cell.l.Target;
              }
            });
          }
        }

        setParsedProducts(data);
      } catch (err) {
        console.error("Error parsing excel:", err);
        setBulkError("Unable to read Excel file. Please ensure it is a valid .xlsx, .xls, or .csv file.");
        setParsedProducts([]);
      }
    };
    reader.readAsBinaryString(file);
  };

  const handleBulkImageFilesChange = (e) => {
    const files = Array.from(e.target.files || []);
    setBulkImageFiles(files);
  };

  const handleBulkUpload = async () => {
    if (!bulkFile && parsedProducts.length === 0) {
      Swal.fire({
        icon: "warning",
        title: "No File Selected",
        text: "Please select an Excel file (.xlsx, .xls, .csv) to upload.",
      });
      return;
    }

    try {
      setBulkUploading(true);
      const token = localStorage.getItem("token");
      const formData = new FormData();
      if (bulkFile) {
        formData.append("file", bulkFile);
      } else {
        formData.append("products", JSON.stringify(parsedProducts));
      }

      if (bulkImageFiles.length > 0) {
        bulkImageFiles.forEach((imgFile) => {
          formData.append("images", imgFile);
        });
      }

      const response = await axios.post(
        `${Base_Url}/product/bulk-import`,
        formData,
        {
          headers: {
            Authorization: `${token}`,
            "Content-Type": "multipart/form-data",
          },
        }
      );

      setBulkUploading(false);
      resetBulkModalState();

      const warnings = response.data?.warnings || [];
      const rowErrors = response.data?.errors || [];
      const extraDetails = [];
      if (warnings.length > 0) {
        extraDetails.push(`${warnings.length} product(s) had no image and were saved without images.`);
      }
      if (rowErrors.length > 0) {
        extraDetails.push(`${rowErrors.length} row(s) skipped due to validation errors (e.g., ${rowErrors[0]}).`);
      }

      Swal.fire({
        icon: rowErrors.length > 0 || warnings.length > 0 ? "info" : "success",
        title: "Products Imported!",
        text: [response.data.message || "Products added successfully!", ...extraDetails].join(" "),
        confirmButtonColor: "#3085d6",
      });

      // Refresh product list immediately
      fetchData();
    } catch (error) {
      console.error("Error during bulk import:", error);
      setBulkUploading(false);
      const errorMsg =
        error.response?.data?.message ||
        error.response?.data?.error ||
        "Failed to upload and import products. Please check your file columns.";
      Swal.fire({
        icon: "error",
        title: "Import Failed",
        text: errorMsg,
      });
    }
  };

  return (
    <div className="table-responsive container mt-4">
      <div className="d-flex flex-wrap gap-2 mb-3">
        <BootstrapButton
          variant="primary"
          onClick={() => navigate("/add-Product")}
          style={{ marginRight: "10px" }}
        >
          Add product
        </BootstrapButton>

        <BootstrapButton
          variant="primary"
          onClick={exportToExcel}
          style={{ marginRight: "10px" }}
        >
          Export Products
        </BootstrapButton>

        <BootstrapButton
          variant="success"
          onClick={() => setShowBulkModal(true)}
          style={{ marginRight: "10px" }}
        >
          <FaFileExcel style={{ marginRight: "6px" }} /> Add File (Bulk Products)
        </BootstrapButton>

        <BootstrapButton
          variant="outline-success"
          onClick={downloadSampleTemplate}
          style={{ marginRight: "10px" }}
        >
          <FaDownload style={{ marginRight: "6px" }} /> Download Sample Excel
        </BootstrapButton>
      </div>
      <div className="product-sub-headings">
        <div className="custom-search-bar">
          <input
            type="text"
            value={searchInput}
            onChange={(e) => setSearchInput(e.target.value)}
            placeholder="Search by Product Name or Product Category"
          />
          <div className="search-icon">
            <CiSearch />
          </div>
        </div>

        <div className="custom-filter-container">
          <div className="custom-filter">
            <label htmlFor="productCategory">Product Category:</label>
            <select
              id="productCategory"
              value={filterByCategory}
              onChange={(e) => setFilterByCategory(e.target.value)}
            >
              <option value="">All</option>
              {allCategories.map((cat, idx) => (
                <option key={idx} value={cat}>
                  {cat}
                </option>
              ))}
            </select>
          </div>
          <div className="custom-filter">
            <label htmlFor="approved">Approved Products:</label>
            <select
              id="approved"
              value={filterByApproved}
              onChange={(e) => setFilterByApproved(e.target.value)}
            >
              <option value="">All</option>
              <option value="true">Yes (Approved)</option>
              <option value="false">No (Unapproved)</option>
              <option value="pending">Pending</option>
              <option value="rejected">Rejected</option>
            </select>
          </div>
          <div className="custom-filter">
            <label htmlFor="dealOfDay">Deals of the Day:</label>
            <select
              id="dealOfDay"
              value={filterByDealOfDay}
              onChange={(e) => setFilterByDealOfDay(e.target.value)}
            >
              <option value="">All</option>
              <option value="true">Yes</option>
              <option value="false">No</option>
            </select>
          </div>
        </div>
      </div>

      <table className="table table-striped table-bordered">
        <thead>
          <tr>
            {/* <th>ID</th> */}
            <th>Product ID</th>
            <th>Product Category</th>
            <th>Product Name</th>
            <th>Product Type</th>
            <th>Avalable Stock quantity</th>
            <th>Offer Price </th>
            <th>Tekisky Price</th>
            <th>Approved</th>
            <th>Deal's Of The Day</th>
            <th>Action</th>
          </tr>
        </thead>
        <tbody>
          {[...filteredProducts].reverse().map((product) => {
            const approvalState = getApprovalStatus(product);
            return (
            <tr key={product._id}>
              {/* <td>{product._id}</td> */}
              <td> {product.productId}</td>
              <td>{product.productCategory}</td>
              <td>{product.productName}</td>
              <td>{product.productType}</td>
              <td
                style={{
                  color: product.availableStockQty <= 10 ? "red" : "black",
                }}
              >
                {product.availableStockQty}
              </td>
              <td>{product.offerPrice}</td>
              <td>{product.tekiskyPrice}</td>

              <td className="approved-or-not">
                {approvalState === "approved" ? (
                  <FaCheckCircle className="approved-icon" title="Approved" />
                ) : approvalState === "rejected" ? (
                  <FaTimesCircle className="pending-icon" title="Rejected" />
                ) : (
                  <HiOutlineClock
                    className="pending-icon"
                    style={{ color: "#e09f00" }}
                    title="Pending"
                  />
                )}
              </td>
              <td className="approved-or-not">
                {product.dealOfDay ? (
                  <FaCheckCircle className="approved-icon" title="Active" />
                ) : (
                  <HiOutlineClock className="pending-icon" title="Inactive" />
                )}
              </td>

              <td width={"110px"}>
                <BootstrapButton
                  className="more-info-btn"
                  onClick={() => handleMoreInfo(product)}
                >
                  More Info
                </BootstrapButton>
              </td>
            </tr>
            );
          })}
        </tbody>
      </table>

      <Modal
        isOpen={showModal}
        onRequestClose={() => setShowModal(false)}
        style={{
          overlay: {
            backgroundColor: "rgba(0, 0, 0, 0.5)",
          },
          content: {
            width: "80%", // Adjust the width as needed
            maxWidth: "800px", // Adjust the max-width as needed
            margin: "auto",
          },
        }}
      >
        <div className="table-data-inputs">
          <h4>Product Name : {selectedProduct?.productName}</h4>
          <table className="table table-striped  table-bordered">
            <tbody>
              {userRole === "superadmin" ? (
                <>
                  <tr>
                    <th>Product Name </th>
                    <td>
                      {isEditing ? (
                        <input
                          type="text"
                          value={updatedProduct.productName}
                          onChange={(e) =>
                            setUpdatedProduct({
                              ...updatedProduct,
                              productName: e.target.value,
                            })
                          }
                        />
                      ) : (
                        // selectedProduct?.productName
                        selectedProduct?.productName
                      )}
                    </td>
                  </tr>
                </>
              ) : (
                <>
                  <tr>
                    <th>Product Name </th>
                    <td>
                      {isEditing ? (
                        <input
                          type="text"
                          value={updatedProduct.productName}
                          onChange={(e) =>
                            setUpdatedProduct({
                              ...updatedProduct,
                              productName: e.target.value,
                            })
                          }
                        />
                      ) : (
                        selectedProduct?.productName
                      )}
                    </td>
                  </tr>
                </>
              )}

              <tr>
                <th>Product Type</th>
                <td>
                  {isEditing ? (
                    <input
                      type="text"
                      value={updatedProduct.productType}
                      onChange={(e) =>
                        setUpdatedProduct({
                          ...updatedProduct,
                          productType: e.target.value,
                        })
                      }
                    />
                  ) : (
                    selectedProduct?.productType
                  )}
                </td>
              </tr>

              <tr>
                <th>Category</th>
                <td>
                  {isEditing ? (
                    <input
                      type="text"
                      value={updatedProduct.productCategory}
                      onChange={(e) =>
                        setUpdatedProduct({
                          ...updatedProduct,
                          productCategory: e.target.value,
                        })
                      }
                    />
                  ) : (
                    selectedProduct?.productCategory
                  )}
                </td>
              </tr>
              {userRole === "superadmin" ? (
                <tr>
                  <th>Brand</th>
                  <td>
                    {isEditing ? (
                      <input
                        type="text"
                        value={updatedProduct.productBrand}
                        onChange={(e) =>
                          setUpdatedProduct({
                            ...updatedProduct,
                            productBrand: e.target.value,
                          })
                        }
                      />
                    ) : (
                      selectedProduct?.productBrand
                    )}
                  </td>
                </tr>
              ) : (
                <tr>
                  <th>Brand</th>
                  <td>{selectedProduct?.productBrand}</td>
                </tr>
              )}

              <tr>
                <th>Stock Quantity</th>
                <td>
                  {isEditing ? (
                    <input
                      type="number"
                      value={updatedProduct.availableStockQty}
                      onChange={(e) =>
                        setUpdatedProduct({
                          ...updatedProduct,
                          availableStockQty: e.target.value,
                        })
                      }
                    />
                  ) : (
                    selectedProduct?.availableStockQty
                  )}
                </td>
              </tr>
              <tr>
                <th>MRP</th>
                <td>
                  {isEditing ? (
                    <input
                      type="number"
                      value={updatedProduct.mrp}
                      onChange={(e) =>
                        setUpdatedProduct({
                          ...updatedProduct,
                          mrp: e.target.value,
                        })
                      }
                    />
                  ) : (
                    selectedProduct?.mrp
                  )}
                </td>
              </tr>
              <tr>
                <th>Offer Price</th>
                <td>
                  {isEditing ? (
                    <input
                      type="number"
                      value={updatedProduct.offerPrice}
                      onChange={(e) =>
                        setUpdatedProduct({
                          ...updatedProduct,
                          offerPrice: e.target.value,
                        })
                      }
                    />
                  ) : (
                    selectedProduct?.offerPrice
                  )}
                </td>
              </tr>
              <tr>
                <th>Tekisky Price</th>
                <td>
                  {isEditing ? (
                    <input
                      type="number"
                      value={updatedProduct.tekiskyPrice}
                      onChange={(e) =>
                        setUpdatedProduct({
                          ...updatedProduct,
                          tekiskyPrice: e.target.value,
                        })
                      }
                    />
                  ) : (
                    selectedProduct?.tekiskyPrice
                  )}
                </td>
              </tr>
              {selectedProduct?.productCategory !== "CLOTHES" && isEditing ? (
                <tr>
                  <th>Weight / Size</th>
                  <td>
                    <input
                      type="number"
                      value={updatedProduct.packetweight}
                      onChange={(e) =>
                        setUpdatedProduct({
                          ...updatedProduct,
                          packetweight: e.target.value,
                        })
                      }
                    />
                    <select
                      value={updatedProduct.unitOfMeasure}
                      onChange={(e) =>
                        setUpdatedProduct({
                          ...updatedProduct,
                          unitOfMeasure: e.target.value,
                        })
                      }
                    >
                      <option value="">Select Unit</option>
                      <option value="gram">Gram (g)</option>
                      <option value="kg">Kilogram (kg)</option>
                      <option value="ml">Milliliter (ml)</option>
                      <option value="l">Liter (l)</option>
                      <option value="s">S (36)</option>
                      <option value="m">M (38)</option>
                      <option value="L">L (40)</option>
                      <option value="xl">XL (42)</option>
                      <option value="xxl">XXL (44)</option>
                      <option value="Inch">Inch</option>
                      <option value="cm">cm</option>
                      <option value="Each">Each</option>
                      <option value="Piece">Piece</option>
                      <option value="Nos">Nos</option>
                    </select>
                  </td>
                </tr>
              ) : null}

              {selectedProduct?.color && ( // Check if color exists in the product
                <tr>
                  <th>Color</th>
                  <td>
                    {isEditing ? (
                      <input
                        type="text"
                        value={updatedProduct.color}
                        onChange={(e) =>
                          setUpdatedProduct({
                            ...updatedProduct,
                            color: e.target.value,
                          })
                        }
                      />
                    ) : (
                      selectedProduct.color
                    )}
                  </td>
                </tr>
              )}

              {selectedProduct?.material && ( // Check if material exists in the product
                <tr>
                  <th>Material</th>
                  <td>
                    {isEditing ? (
                      <input
                        type="text"
                        value={updatedProduct.material}
                        onChange={(e) =>
                          setUpdatedProduct({
                            ...updatedProduct,
                            material: e.target.value,
                          })
                        }
                      />
                    ) : (
                      selectedProduct.material
                    )}
                  </td>
                </tr>
              )}

              {selectedProduct?.size && ( // Check if size exists in the product
                <tr>
                  <th>Size</th>
                  <td>
                    {isEditing ? (
                      <input
                        type="text"
                        value={updatedProduct.size}
                        onChange={(e) =>
                          setUpdatedProduct({
                            ...updatedProduct,
                            size: e.target.value,
                          })
                        }
                      />
                    ) : (
                      selectedProduct.size
                    )}
                  </td>
                </tr>
              )}

              <tr>
                <th>Description</th>
                <td>
                  {isEditing ? (
                    <input
                      type="text"
                      value={updatedProduct.description}
                      onChange={(e) =>
                        setUpdatedProduct({
                          ...updatedProduct,
                          description: e.target.value,
                        })
                      }
                    />
                  ) : (
                    selectedProduct?.description
                  )}
                </td>
              </tr>
              <tr>
                <th>Created At</th>
                <td>
                  <b>
                    {" "}
                    {new Date(selectedProduct?.createdAt).toLocaleString(
                      "en-IN",
                      {
                        day: "2-digit",
                        month: "short",
                        year: "numeric",
                        hour: "2-digit",
                        minute: "2-digit",
                        second: "2-digit",
                      }
                    )}
                  </b>
                </td>
              </tr>

              <tr>
                <th>Header</th>
                <td>
                  {isEditing ? (
                    <input
                      type="text"
                      value={updatedProduct.header}
                      onChange={(e) =>
                        setUpdatedProduct({
                          ...updatedProduct,
                          header: e.target.value,
                        })
                      }
                    />
                  ) : (
                    selectedProduct?.header
                  )}
                </td>
              </tr>
              {/* <tr>
                <th>Created By</th>
                <td>
                  {isEditing ? (
                    <input
                      type="text"
                      value={updatedProduct.createdBy}
                      onChange={(e) =>
                        setUpdatedProduct({
                          ...updatedProduct,
                          createdBy: e.target.value,
                        })
                      }
                    />
                  ) : (
                    selectedProduct?.createdBy
                  )}
                </td>
              </tr> */}
              {[
                "DATES",
                "HOMEMADE SNACKS",
                "KIRANA DUKAAN",
                "COSMETIC",
              ].includes(selectedProduct?.productCategory) && (
                <>
                  <tr>
                    <th>Manufacture Date</th>
                    <td>
                      {isEditing ? (
                        <input
                          type="text"
                          value={updatedProduct.manufactureDate}
                          onChange={(e) =>
                            setUpdatedProduct({
                              ...updatedProduct,
                              manufactureDate: e.target.value,
                            })
                          }
                        />
                      ) : (
                        selectedProduct?.manufactureDate
                      )}
                    </td>
                  </tr>
                  <tr>
                    <th>Expiry Date</th>
                    <td>
                      {isEditing ? (
                        <input
                          type="text"
                          value={updatedProduct.expiryDate}
                          onChange={(e) =>
                            setUpdatedProduct({
                              ...updatedProduct,
                              expiryDate: e.target.value,
                            })
                          }
                        />
                      ) : (
                        selectedProduct?.expiryDate
                      )}
                    </td>
                  </tr>
                </>
              )}
              <tr>
                <th>Seller Information</th>
                <td>
                  {isEditing ? (
                    <input
                      type="text"
                      value={updatedProduct.sellerInformation}
                      onChange={(e) =>
                        setUpdatedProduct({
                          ...updatedProduct,
                          sellerInformation: e.target.value,
                        })
                      }
                    />
                  ) : (
                    selectedProduct?.sellerInformation
                  )}
                </td>
              </tr>
              {userRole === "superadmin" && (
                <>
                  <tr>
                    <th>Deal of the Day</th>
                    <td>
                      {isEditing ? (
                        <select
                          value={String(Boolean(updatedProduct.dealOfDay))}
                          onChange={(e) =>
                            setUpdatedProduct({
                              ...updatedProduct,
                              dealOfDay: e.target.value === "true",
                            })
                          }
                        >
                          <option value="true">Active (Yes)</option>
                          <option value="false">Inactive (No)</option>
                        </select>
                      ) : (
                        <div className="d-flex flex-wrap align-items-center gap-2">
                          <span
                            className={`badge ${
                              selectedProduct?.dealOfDay
                                ? "bg-success"
                                : "bg-secondary"
                            }`}
                          >
                            {getDealOfDayLabel(selectedProduct)}
                          </span>
                          <button
                            type="button"
                            className={`btn btn-sm ${
                              selectedProduct?.dealOfDay
                                ? "btn-outline-danger"
                                : "btn-success"
                            }`}
                            disabled={statusUpdating}
                            onClick={() =>
                              handleDealOfDayToggle(!selectedProduct?.dealOfDay)
                            }
                          >
                            {selectedProduct?.dealOfDay
                              ? "Turn OFF"
                              : "Turn ON"}
                          </button>
                        </div>
                      )}
                    </td>
                  </tr>
                  <tr>
                    <th>Approval Status</th>
                    <td>
                      {isEditing ? (
                        <select
                          value={
                            updatedProduct.approvalStatus ||
                            getApprovalStatus(updatedProduct)
                          }
                          onChange={(e) => {
                            const nextStatus = e.target.value;
                            setUpdatedProduct({
                              ...updatedProduct,
                              approvalStatus: nextStatus,
                              approved: nextStatus === "approved",
                            });
                          }}
                        >
                          <option value="pending">Pending</option>
                          <option value="approved">Approved</option>
                          <option value="rejected">Rejected</option>
                        </select>
                      ) : (
                        <div className="d-flex flex-wrap align-items-center gap-2">
                          {(() => {
                            const currentStatus = getApprovalStatus(selectedProduct);
                            const badgeClass =
                              currentStatus === "approved"
                                ? "bg-success"
                                : currentStatus === "rejected"
                                ? "bg-danger"
                                : "bg-warning text-dark";
                            return (
                              <>
                                <span className={`badge ${badgeClass}`}>
                                  {getApprovalStatusLabel(selectedProduct)}
                                </span>
                                <button
                                  type="button"
                                  className="btn btn-sm btn-success"
                                  disabled={
                                    statusUpdating || currentStatus === "approved"
                                  }
                                  onClick={() => handleApprovalAction("approved")}
                                >
                                  Approve Product
                                </button>
                                <button
                                  type="button"
                                  className="btn btn-sm btn-danger"
                                  disabled={
                                    statusUpdating || currentStatus === "rejected"
                                  }
                                  onClick={() => handleApprovalAction("rejected")}
                                >
                                  Reject Product
                                </button>
                              </>
                            );
                          })()}
                        </div>
                      )}
                    </td>
                  </tr>
                </>
              )}
              {(selectedProduct?.variants?.length > 0 || isEditing) && (
                <tr>
                  <th>Product Variants</th>
                  <td>
                    {isEditing ? (
                      <VariantManager
                        category={updatedProduct.productCategory}
                        variants={updatedProduct.variants || []}
                        defaultPrice={updatedProduct.offerPrice}
                        defaultMrp={updatedProduct.mrp}
                        onChange={(nextVariants) => {
                          const totalStock = nextVariants
                            .filter((v) => v.enabled !== false)
                            .reduce((sum, v) => sum + Number(v.stock || 0), 0);
                          setUpdatedProduct((prev) => ({
                            ...prev,
                            variants: nextVariants,
                            ...(nextVariants.length > 0
                              ? { availableStockQty: totalStock }
                              : {}),
                          }));
                        }}
                      />
                    ) : (
                      <div className="table-responsive">
                        <table className="table table-sm table-bordered mb-0" style={{ fontSize: "12px" }}>
                          <thead className="table-light">
                            <tr>
                              <th>Label</th>
                              <th>Attributes</th>
                              <th>Offer Price</th>
                              <th>MRP</th>
                              <th>Stock</th>
                              <th>Status</th>
                            </tr>
                          </thead>
                          <tbody>
                            {selectedProduct.variants.map((v, idx) => (
                              <tr key={v.variantId || idx}>
                                <td className="fw-semibold">{v.label}</td>
                                <td>
                                  {v.attributes &&
                                    Object.entries(v.attributes).map(([k, val]) => (
                                      <span
                                        key={k}
                                        className="badge bg-light text-dark border me-1"
                                      >
                                        {k}: {val}
                                      </span>
                                    ))}
                                </td>
                                <td>₹{v.price}</td>
                                <td>₹{v.mrp ?? v.price}</td>
                                <td>{v.stock}</td>
                                <td>
                                  <span
                                    className={`badge ${
                                      v.enabled !== false ? "bg-success" : "bg-secondary"
                                    }`}
                                  >
                                    {v.enabled !== false ? "Enabled" : "Disabled"}
                                  </span>
                                </td>
                              </tr>
                            ))}
                          </tbody>
                        </table>
                      </div>
                    )}
                  </td>
                </tr>
              )}
              <tr>
                <th>Images</th>
                <td>
                  <div className="image-container">
                    {Array.isArray(updatedProduct.imageURL) &&
                    updatedProduct.imageURL.length > 0 ? (
                      updatedProduct.imageURL.map((url, index) => (
                        <div key={index} className="image-wrapper">
                          {isEditing && (
                            <button
                              className="cancel-img-btn"
                              onClick={() => handleRemoveImage(index)}
                            >
                              <MdCancel />
                            </button>
                          )}
                          <img
                            src={url}
                            alt={`Product ${index + 1}`}
                            className="modal-image"
                          />
                        </div>
                      ))
                    ) : (
                      <span className="text-muted small">No image available</span>
                    )}
                    {isEditing && (
                      <input
                        type="file"
                        multiple
                        onChange={handleImageChange}
                      />
                    )}
                  </div>
                </td>
              </tr>

              <th>Actions</th>
              <th>
                <div className="option-buttons menu-buttons">
                  {isEditing ? (
                    <button
                      className="btn btn-success product-list-btn"
                      onClick={() => {
                        handleUpdate();
                        // alert("Are You Sure You Want To Save Changes");
                      }}
                    >
                      Save Changes
                    </button>
                  ) : (
                    <button
                      className="btn btn-warning  product-list-btn"
                      onClick={() => {
                        setEditing(true);
                        setUpdatedProduct({
                          ...selectedProduct,
                          approvalStatus: getApprovalStatus(selectedProduct),
                          imageURL: Array.isArray(selectedProduct?.imageURL)
                            ? selectedProduct.imageURL
                            : [],
                          variants: Array.isArray(selectedProduct?.variants)
                            ? selectedProduct.variants
                            : [],
                        });
                      }}
                    >
                      Update Product
                    </button>
                  )}
                  <button
                    className="btn btn-danger   product-list-btn"
                    onClick={() => handleDelete()}
                  >
                    Delete Product
                  </button>
                </div>
              </th>
            </tbody>
          </table>
          <button
            className="btn btn-secondary"
            onClick={() => setShowModal(false)}
          >
            Close
          </button>
        </div>
      </Modal>

      {/* Modal for Bulk Upload Products via Excel */}
      <Modal
        isOpen={showBulkModal}
        onRequestClose={() => {
          if (!bulkUploading) {
            resetBulkModalState();
          }
        }}
        style={{
          overlay: {
            backgroundColor: "rgba(0, 0, 0, 0.6)",
            zIndex: 1050,
          },
          content: {
            width: "90%",
            maxWidth: "850px",
            maxHeight: "88vh",
            margin: "auto",
            borderRadius: "12px",
            padding: "24px",
            overflow: "auto",
          },
        }}
      >
        <div>
          <div className="d-flex justify-content-between align-items-center border-bottom pb-2 mb-3">
            <h4 className="m-0 text-primary d-flex align-items-center">
              <FaFileExcel className="me-2 text-success" /> Add File (Bulk Products)
            </h4>
            <button
              className="btn btn-sm btn-outline-secondary"
              onClick={resetBulkModalState}
              disabled={bulkUploading}
            >
              ✕
            </button>
          </div>

          <div className="alert alert-info p-3 mb-3" style={{ fontSize: "14px" }}>
            <strong>How to add multiple products in one go:</strong>
            <ol className="mb-1 ps-3 mt-1">
              <li>
                Download our Excel template with all Product Schema columns:{" "}
                <button
                  type="button"
                  className="btn btn-sm btn-link p-0 fw-bold text-decoration-underline"
                  onClick={downloadSampleTemplate}
                >
                  Download Sample Excel Template (.xlsx)
                </button>
              </li>
              <li>
                Fill your product details. In <code>imageURL</code>, enter full{" "}
                <code>https://...</code> image URLs OR image filenames (e.g.{" "}
                <code>perfume1.jpg</code>) or name image files after{" "}
                <code>productId</code> (e.g. <code>TM_PERF_001.jpg</code>).
              </li>
              <li>Select your Excel file (and optional local image files) below, verify the preview, and click <strong>"Import Products"</strong>.</li>
            </ol>
          </div>

          <div className="card p-3 mb-3 bg-light">
            <label className="form-label fw-bold mb-2">
              1. Select Excel File (.xlsx, .xls, .csv):
            </label>
            <input
              type="file"
              ref={fileInputRef}
              accept=".xlsx, .xls, .csv"
              className="form-control mb-3"
              onChange={handleBulkFileChange}
              disabled={bulkUploading}
            />

            <label className="form-label fw-bold mb-2">
              2. Upload Product Images (Optional — only if Excel uses filenames or Product IDs):
            </label>
            <input
              type="file"
              ref={imageFilesInputRef}
              accept="image/*"
              multiple
              className="form-control"
              onChange={handleBulkImageFilesChange}
              disabled={bulkUploading}
            />
            {bulkImageFiles.length > 0 && (
              <div className="text-success mt-2 small">
                {bulkImageFiles.length} image file(s) selected for mapping.
              </div>
            )}
            {bulkError && <div className="text-danger mt-2 small">{bulkError}</div>}
          </div>

          {parsedProducts.length > 0 && (
            <div className="mb-3">
              <div className="d-flex flex-wrap justify-content-between align-items-center gap-2 mb-2">
                <span className="badge bg-success fs-6">
                  {parsedProducts.length} Product(s) Detected in File
                </span>
                <div className="d-flex gap-2 small">
                  <span className="badge bg-primary">
                    {bulkImageStats.valid} Valid Images
                  </span>
                  {bulkImageStats.missing > 0 && (
                    <span className="badge bg-warning text-dark">
                      {bulkImageStats.missing} Missing Image
                    </span>
                  )}
                  {bulkImageStats.invalid > 0 && (
                    <span className="badge bg-danger">
                      {bulkImageStats.invalid} Invalid Image Ref
                    </span>
                  )}
                </div>
              </div>

              {(bulkImageStats.missing > 0 || bulkImageStats.invalid > 0) && (
                <div className="alert alert-warning py-2 px-3 small mb-2">
                  {bulkImageStats.invalid > 0 && (
                    <div>
                      <strong>Invalid images ({bulkImageStats.invalid}):</strong> Rows with invalid URLs or unmatched filenames will be rejected.
                    </div>
                  )}
                  {bulkImageStats.missing > 0 && (
                    <div>
                      <strong>Missing images ({bulkImageStats.missing}):</strong> Rows without images will be imported with no image (old images will never be reused).
                    </div>
                  )}
                </div>
              )}

              <div className="table-responsive" style={{ maxHeight: "240px", overflowY: "auto", border: "1px solid #dee2e6", borderRadius: "6px" }}>
                <table className="table table-sm table-striped table-hover m-0" style={{ fontSize: "12px" }}>
                  <thead className="table-primary sticky-top">
                    <tr>
                      <th>#</th>
                      <th>Image</th>
                      <th>Product ID</th>
                      <th>Product Name</th>
                      <th>Category</th>
                      <th>Brand</th>
                      <th>Stock</th>
                      <th>Offer Price</th>
                    </tr>
                  </thead>
                  <tbody>
                    {parsedProducts.slice(0, 10).map((p, idx) => {
                      const imgRes = resolvePreviewRowImages(p, previewImageLookup);
                      return (
                        <tr key={idx}>
                          <td>{idx + 1}</td>
                          <td>
                            {imgRes.status === "valid" && imgRes.urls[0] ? (
                              <img
                                src={imgRes.urls[0]}
                                alt="preview"
                                style={{
                                  width: "36px",
                                  height: "36px",
                                  objectFit: "cover",
                                  borderRadius: "4px",
                                }}
                              />
                            ) : imgRes.status === "invalid" ? (
                              <span className="badge bg-danger">Invalid</span>
                            ) : (
                              <span className="badge bg-warning text-dark">Missing</span>
                            )}
                          </td>
                          <td>
                            {getBulkRowField(p, ["productId", "sku", "id"]) || "Auto"}
                          </td>
                          <td className="fw-semibold">
                            {getBulkRowField(p, ["productName", "name", "title"]) || "—"}
                          </td>
                          <td>
                            {getBulkRowField(p, ["productCategory", "category"]) || "—"}
                          </td>
                          <td>
                            {getBulkRowField(p, ["productBrand", "brand"]) || "—"}
                          </td>
                          <td>
                            {getBulkRowField(p, ["availableStockQty", "stock", "quantity", "qty"]) ?? 0}
                          </td>
                          <td className="text-success fw-bold">
                            ₹{getBulkRowField(p, ["offerPrice", "sellingPrice", "price"]) ?? 0}
                          </td>
                        </tr>
                      );
                    })}
                  </tbody>
                </table>
              </div>
            </div>
          )}

          <div className="d-flex justify-content-end gap-2 border-top pt-3">
            <button
              className="btn btn-secondary"
              onClick={resetBulkModalState}
              disabled={bulkUploading}
            >
              Cancel
            </button>
            <button
              className="btn btn-success d-flex align-items-center"
              onClick={handleBulkUpload}
              disabled={bulkUploading || (!bulkFile && parsedProducts.length === 0)}
            >
              {bulkUploading ? (
                <>
                  <span className="spinner-border spinner-border-sm me-2" role="status" aria-hidden="true"></span>
                  Importing Products...
                </>
              ) : (
                <>
                  <FaUpload className="me-2" />
                  Import {parsedProducts.length > 0 ? `${parsedProducts.length} Products` : "Products"}
                </>
              )}
            </button>
          </div>
        </div>
      </Modal>
    </div>
  );
};

export default ProductList;
