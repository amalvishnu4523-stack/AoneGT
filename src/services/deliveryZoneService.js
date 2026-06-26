import api from "./api/interceptors";
import { ENDPOINTS } from "./api/endpoints";

// Strip undefined / null / "" from query params
const clean = (params) =>
  Object.fromEntries(
    Object.entries(params).filter(([, v]) => v !== undefined && v !== null && v !== "")
  );

// ── GET /api/admin/delivery-zones/
// Returns all delivery zones, optionally filtered
export const getDeliveryZones = async (params = {}) => {
  const response = await api.get(ENDPOINTS.DELIVERY_ZONES.LIST, {
    params: clean(params),
  });
  return response.data;
};

// ── POST /api/admin/delivery-zones/
// Create a new delivery zone
// payload example: { name, min_order_amount, delivery_fee, is_active, areas: [] }
export const createDeliveryZone = async (payload) => {
  const response = await api.post(ENDPOINTS.DELIVERY_ZONES.CREATE, payload);
  return response.data;
};

// ── PATCH /api/admin/delivery-zones/?id=1
// Update an existing delivery zone
export const updateDeliveryZone = async (zoneId, payload) => {
  const response = await api.patch(ENDPOINTS.DELIVERY_ZONES.UPDATE(zoneId), payload);
  return response.data;
};

// ── DELETE /api/admin/delivery-zones/?id=2
// Delete a delivery zone
export const deleteDeliveryZone = async (zoneId) => {
  const response = await api.delete(ENDPOINTS.DELIVERY_ZONES.DELETE(zoneId));
  return response.data;
};

// ── PATCH /api/admin/delivery-zones/toggle/?id=1
// Toggle a delivery zone active / inactive
export const toggleDeliveryZone = async (zoneId) => {
  const response = await api.patch(ENDPOINTS.DELIVERY_ZONES.TOGGLE(zoneId));
  return response.data;
};
