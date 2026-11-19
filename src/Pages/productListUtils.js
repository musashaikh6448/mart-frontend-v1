export const matchesProductSearch = (
  product,
  searchInput,
  filterByApproved,
  filterByDealOfDay,
  filterByCategory = ""
) => {
  const normalizedSearch = (searchInput || "").toLowerCase();

  const productName = product?.productName ?? "";
  const productCategory = product?.productCategory ?? "";

  const productNameMatch = String(productName).toLowerCase().includes(normalizedSearch);
  const productCategoryMatch = String(productCategory)
    .toLowerCase()
    .includes(normalizedSearch);

  const approvedMatch =
    filterByApproved === "" ||
    String(product?.approved ?? "") === filterByApproved;
  const dealOfDayMatch =
    filterByDealOfDay === "" ||
    String(product?.dealOfDay ?? "") === filterByDealOfDay;

  const categoryMatch =
    !filterByCategory ||
    String(productCategory).trim().toLowerCase() === filterByCategory.trim().toLowerCase();

  return (
    (productNameMatch || productCategoryMatch) &&
    approvedMatch &&
    dealOfDayMatch &&
    categoryMatch
  );
};
