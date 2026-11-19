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
import { FaCheckCircle, FaFileExcel, FaDownload, FaUpload } from "react-icons/fa";
import * as XLSX from "xlsx";
import { Base_Url } from "../common/Apis";
import { matchesProductSearch } from "./productListUtils";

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
  const [parsedProducts, setParsedProducts] = useState([]);
  const [bulkUploading, setBulkUploading] = useState(false);
  const [bulkError, setBulkError] = useState("");
  const fileInputRef = useRef(null);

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
    imageURL: [], 
    size: "",
    color: "",
    material: "",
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
        dealOfDay: selectedProduct.dealOfDay,
        approved: selectedProduct.approved,
        imageURL: selectedProduct.imageURL,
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
      // Check if any required field is empty
      // if (requiredFields.some((field) => !updatedProduct[field])) {
      //   Swal.fire({
      //     icon: "error",
      //     title: "Validation Error",
      //     text: "Please fill in all required fields.",
      //   });
      //   return;
      // }

      // Send a request to update the product by ID
      try {
        const token = localStorage.getItem("token");
        await axios.put(
          `${Base_Url}/product/update/${selectedProduct?._id}`,
          updatedProduct,
          {
            headers: {
              Authorization: `${token}`,
            },
          }
        );
        // Handle success
      } catch (error) {
        console.error("Error updating product:", error);
        // Handle error
      }

      // Display SweetAlert on successful update
      Swal.fire({
        icon: "success",
        title: "Success!",
        text: `${selectedProduct?.productName} has been updated successfully.`,
      });

      // Close the modal and refresh the product list
      setShowModal(false);

      setProducts(
        products.map((product) =>
          product._id === selectedProduct?._id
            ? { ...product, ...updatedProduct }
            : product
        )
      );

      // Set isEditing to false after successful update
      setEditing(false);
    } catch (error) {
      console.error("Error updating product:", error);
      // toast.error("Failed to update the product");
    } finally {
      setLoading(false); // Set loading to false after the update process, whether successful or not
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
        const data = XLSX.utils.sheet_to_json(ws);
        setParsedProducts(data);
      } catch (err) {
        console.error("Error parsing excel:", err);
        setBulkError("Unable to read Excel file. Please ensure it is a valid .xlsx, .xls, or .csv file.");
        setParsedProducts([]);
      }
    };
    reader.readAsBinaryString(file);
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
      setShowBulkModal(false);
      setBulkFile(null);
      setParsedProducts([]);
      if (fileInputRef.current) {
        fileInputRef.current.value = "";
      }

      Swal.fire({
        icon: "success",
        title: "Products Imported!",
        text: response.data.message || "Products added successfully!",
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
              <option value="true">Yes</option>
              <option value="false">No</option>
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
          {filteredProducts.reverse().map((product) => (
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
                {product.approved ? (
                  <FaCheckCircle className="approved-icon" />
                ) : (
                  <HiOutlineClock className="pending-icon" />
                )}
              </td>
              <td className="approved-or-not">
                {product.dealOfDay ? (
                  <FaCheckCircle className="approved-icon" />
                ) : (
                  <HiOutlineClock className="pending-icon" />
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
          ))}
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
                          value={updatedProduct.dealOfDay}
                          onChange={(e) =>
                            setUpdatedProduct({
                              ...updatedProduct,
                              dealOfDay: e.target.value === "true",
                            })
                          }
                        >
                          <option value="true">Yes</option>
                          <option value="false">No</option>
                        </select>
                      ) : selectedProduct?.dealOfDay ? (
                        "Yes"
                      ) : (
                        "No"
                      )}
                    </td>
                  </tr>
                  <tr>
                    <th>Approved</th>
                    <td>
                      {isEditing ? (
                        <select
                          value={updatedProduct.approved}
                          onChange={(e) =>
                            setUpdatedProduct({
                              ...updatedProduct,
                              approved: e.target.value === "true",
                            })
                          }
                        >
                          <option value="true">Yes</option>
                          <option value="false">No</option>
                        </select>
                      ) : selectedProduct?.approved ? (
                        "Yes"
                      ) : (
                        "No"
                      )}
                    </td>
                  </tr>
                </>
              )}
              <tr>
                <th>Images</th>
                <td>
                  <div className="image-container">
                    {updatedProduct.imageURL.map((url, index) => (
                      <div key={index} className="image-wrapper">
                        {isEditing && (
                          <button className="cancel-img-btn" onClick={() => handleRemoveImage(index)}>
                            <MdCancel />
                          </button>
                        )}
                        <img
                          src={url}
                          alt={`Product ${index + 1}`}
                          className="modal-image"
                        />
                      </div>
                    ))}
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
                        setUpdatedProduct({ ...selectedProduct });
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
            setShowBulkModal(false);
            setBulkFile(null);
            setParsedProducts([]);
            setBulkError("");
          }
        }}
        style={{
          overlay: {
            backgroundColor: "rgba(0, 0, 0, 0.6)",
            zIndex: 1050,
          },
          content: {
            width: "90%",
            maxWidth: "780px",
            maxHeight: "85vh",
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
              onClick={() => {
                setShowBulkModal(false);
                setBulkFile(null);
                setParsedProducts([]);
                setBulkError("");
              }}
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
              <li>Fill your product details in the Excel file and save it.</li>
              <li>Select your Excel file below and click <strong>"Import Products"</strong>.</li>
            </ol>
          </div>

          <div className="card p-3 mb-3 bg-light">
            <label className="form-label fw-bold mb-2">Select Excel File (.xlsx, .xls, .csv):</label>
            <input
              type="file"
              ref={fileInputRef}
              accept=".xlsx, .xls, .csv"
              className="form-control"
              onChange={handleBulkFileChange}
              disabled={bulkUploading}
            />
            {bulkError && <div className="text-danger mt-2 small">{bulkError}</div>}
          </div>

          {parsedProducts.length > 0 && (
            <div className="mb-3">
              <div className="d-flex justify-content-between align-items-center mb-2">
                <span className="badge bg-success fs-6">
                  {parsedProducts.length} Product(s) Detected in File
                </span>
                <small className="text-muted">Preview of first 5 products</small>
              </div>

              <div className="table-responsive" style={{ maxHeight: "220px", overflowY: "auto", border: "1px solid #dee2e6", borderRadius: "6px" }}>
                <table className="table table-sm table-striped table-hover m-0" style={{ fontSize: "12px" }}>
                  <thead className="table-primary sticky-top">
                    <tr>
                      <th>#</th>
                      <th>Product Name</th>
                      <th>Category</th>
                      <th>Brand</th>
                      <th>Stock</th>
                      <th>MRP</th>
                      <th>Offer Price</th>
                    </tr>
                  </thead>
                  <tbody>
                    {parsedProducts.slice(0, 5).map((p, idx) => (
                      <tr key={idx}>
                        <td>{idx + 1}</td>
                        <td className="fw-semibold">{p.productName || p["Product Name"] || "—"}</td>
                        <td>{p.productCategory || p["Product Category"] || "—"}</td>
                        <td>{p.productBrand || p["Product Brand"] || "—"}</td>
                        <td>{p.availableStockQty || p["Available Stock Quantity"] || 0}</td>
                        <td>₹{p.mrp || p["MRP"] || 0}</td>
                        <td className="text-success fw-bold">₹{p.offerPrice || p["Offer Price"] || 0}</td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            </div>
          )}

          <div className="d-flex justify-content-end gap-2 border-top pt-3">
            <button
              className="btn btn-secondary"
              onClick={() => {
                setShowBulkModal(false);
                setBulkFile(null);
                setParsedProducts([]);
                setBulkError("");
              }}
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
