import api from "./api/interceptors";
import { ENDPOINTS } from "./api/endpoints";

// Fetch paginated list of stores with optional filters
export const fetchStoresList = async (params = {}) => {
  const response = await api.get(
    ENDPOINTS.STORES.LIST(params)
  );

  return response.data;
};

// Toggle the visibility status of a specific store
// PATCH /api/admin/stores/visibility/?id=:id  { is_active: "true" | "false" }
export const toggleStoreVisibility = async (id, isActive) => {
  const response = await api.patch(
    ENDPOINTS.STORES.VISIBILITY(id),
    { is_active: String(isActive) }   // API expects string "true"/"false"
  );
  return response.data;
};

// Update the display order of the stores list
export const reorderStores = async (data) => {
  try {
    const response = await api.patch(ENDPOINTS.STORES.REORDER, data);
    return response.data;
  } catch (err) {
    console.error('[reorderStores] status:', err?.response?.status, 'body:', JSON.stringify(err?.response?.data));
    throw err;
  }
};





// banner 

// Fetch paginated list of banners with optional filters
export const fetchBannersList = async (params = {}) => {
  const response = await api.get(
    ENDPOINTS.BANNERS.LIST(params)
  );
  return response.data;
};

// Create a new banner — POST /api/admin/banners/
// Body: { store_id, title, subtitle, image_url, link_url }
export const createBanner = async (data) => {
  console.log('[createBanner] payload:', JSON.stringify(data));
  try {
    const response = await api.post(ENDPOINTS.BANNERS.CREATE, data);
    console.log('[createBanner] success:', response.data);
    return response.data;
  } catch (err) {
    console.error('[createBanner] error:', err?.response?.status, JSON.stringify(err?.response?.data));
    throw err;
  }
};

// Get details of a single banner by ID
export const fetchBannerDetails = async (id) => {
  const response = await api.get(
    ENDPOINTS.BANNERS.DETAILS(id)
  );
  return response.data;
};

// Update a banner's information (using PUT or PATCH)
export const updateBanner = async (id, data) => {
  const response = await api.put(
    ENDPOINTS.BANNERS.DETAILS(id),
    data
  );
  return response.data;
};

// Delete a banner
export const deleteBanner = async (id) => {
  const response = await api.delete(
    ENDPOINTS.BANNERS.DETAILS(id)
  );
  return response.data;
};

// Update the display order of the banners
export const reorderBanners = async (data) => {
  const response = await api.post(
    ENDPOINTS.BANNERS.REORDER,
    data
  );
  return response.data;
};





// Fetch paginated list of FAQs with optional search
export const fetchFaqsList = async (params = {}) => {
  const response = await api.get(
    ENDPOINTS.FAQS.LIST(params)
  );
  return response.data;
};

// Create a new FAQ item
export const createFaq = async (data) => {
  const response = await api.post(
    ENDPOINTS.FAQS.CREATE,
    data
  );
  return response.data;
};

// Get details of a single FAQ item by ID
export const fetchFaqDetails = async (id) => {
  const response = await api.get(
    ENDPOINTS.FAQS.DETAILS(id)
  );
  return response.data;
};

// Update an FAQ item (using PATCH)
export const updateFaq = async (id, data) => {
  if (!id) throw new Error('[updateFaq] id is undefined — cannot update FAQ');
  const response = await api.patch(
    ENDPOINTS.FAQS.DETAILS(id),
    data
  );
  return response.data;
};

// Delete an FAQ item
export const deleteFaq = async (id) => {
  const response = await api.delete(
    ENDPOINTS.FAQS.DETAILS(id)
  );
  return response.data;
};


// ==========================================
// PAGES API Calls
// ==========================================

// Fetch paginated list of CMS pages with optional search
export const fetchPagesList = async (params = {}) => {
  const response = await api.get(
    ENDPOINTS.PAGES.LIST(params)
  );
  return response.data;
};

// Create a new CMS page
export const createPage = async (data) => {
  const response = await api.post(
    ENDPOINTS.PAGES.CREATE,
    data
  );
  return response.data;
};

// Get details of a single CMS page by ID
export const fetchPageDetails = async (id) => {
  const response = await api.get(
    ENDPOINTS.PAGES.DETAILS(id)
  );
  return response.data;
};

// Update a CMS page (using PATCH)
export const updatePage = async (id, data) => {
  if (!id) throw new Error('[updatePage] id is undefined — cannot update page');
  const response = await api.patch(
    ENDPOINTS.PAGES.DETAILS(id),
    data
  );
  return response.data;
};

// Delete a CMS page
export const deletePage = async (id) => {
  const response = await api.delete(
    ENDPOINTS.PAGES.DETAILS(id)
  );
  return response.data;
};

