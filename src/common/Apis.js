
// export const Base_Url = "https://tekiskymart-render.onrender.com";
// export const Base_Url = "https://tekiskymart-railway-production.up.railway.app";
export const Base_Url =  process.env.REACT_APP_API_URL || "https://old-mart-backend.vercel.app";
// export const Base_Url = "http://localhost:6060";

//  Product APIS

export const getAllProductAPI = "/product/approved";
export const bulkImportProductsAPI = "/product/bulk-import";
export const productApprovalAPI = "/product";
export const saveOrderProductAPI = "/order/saveOrder";
export const sendOtpAPI = "/order/send-otp";
export const verifyOtpAPI = "/order/verify-otp";


//  Orders APIS

export const AllOrderAPI = "/order/getAllOrders";
export const AddProduct = "/product/addproduct";
export const AllUserAPI = "/user/getUsers";
export const updateUserAPI = "/user/updateUser/";
export const deleteUserAPI = "/user/deleteUser/";
export const getOneUserAPI = "/user/getOneUser/";
export const createUserAPI = "/user/createUser";
export const getEnquiryAPI = "/client/getEnquiry";
export const loginAPI = "/user/login";
export const sendLoginOtpAPI = "/user/send-login-otp";
export const loginWithOtpAPI = "/user/login-with-otp";
export const preOrderAPI = "/pre/order";

export const getpreOrderAPI = "/pre/getPreOrders";

export const getCategiesAPI = "/product/getcategories";

export const excelUploadAPI = "/customer/number"

export const allCustomersAPI = "/customer/allCustomerDetails"

// Customer Authentication APIs
export const customerSendOtpAPI = "/api/user-auth/send-otp";
export const customerVerifyOtpAPI = "/api/user-auth/verify-otp";
export const customerLogoutAPI = "/api/user-auth/logout";
export const customerMeAPI = "/api/user-auth/me";

// Customer Account APIs
export const customerProfileAPI = "/api/user/profile";
export const customerOrdersAPI = "/api/user/orders";
export const customerCartAPI = "/api/user/cart";
export const customerCartMergeAPI = "/api/user/cart/merge";
export const customerWishlistAPI = "/api/user/wishlist";
export const customerAddressesAPI = "/api/user/addresses";

