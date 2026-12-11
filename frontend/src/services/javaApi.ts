// Client for the FoodBridge Java + SQL backend (see /backend-java).
// Dev: http://localhost:8080/api      Prod: set VITE_JAVA_API_URL in frontend/.env

const BASE: string =
  (import.meta as any).env?.VITE_JAVA_API_URL ?? "http://localhost:8080/api";

const TOKEN_KEY = "FB_JAVA_TOKEN";

export interface ApiUser {
  id: number; email: string; role: "supermarket" | "ngo" | "admin"; org_name: string;
  address?: string; contact?: string; is_verified: boolean; is_active: boolean;
  latitude?: number; longitude?: number; capacity_kg?: number; meals_served?: number;
}
export interface ApiInventoryItem {
  id: number; supermarket_id: number; item_name: string; category: string; quantity: number;
  unit: string; expiry_date: string; status: "critical" | "near_expiry" | "fresh";
}
export interface ApiDonationItem { id: number; inventory_item_id: number | null; item_name: string; quantity: number }
export interface ApiDonation {
  id: number; supermarket_id: number; ngo_id: number; items: ApiDonationItem[]; item_details: string;
  total_kg: number; status: string; scheduled_date?: string; pickup_time?: string; route_type?: string;
  estimated_time?: number; distance_km?: number; created_at: string;
}
export interface ApiDelivery {
  id: number; donation_id: number; status: "scheduled" | "picked_up" | "in_transit" | "delivered";
  driver_name: string; vehicle_number: string; eta_minutes: number; updated_at: string;
}
export interface ApiNotification {
  id: number; user_id: number; message: string; type: "info" | "warning" | "success"; read: boolean; created_at: string;
}

async function request<T>(method: string, path: string, body?: unknown): Promise<T> {
  const token = localStorage.getItem(TOKEN_KEY);
  const res = await fetch(`${BASE}${path}`, {
    method,
    headers: {
      "Content-Type": "application/json",
      ...(token ? { Authorization: `Bearer ${token}` } : {}),
    },
    body: body === undefined ? undefined : JSON.stringify(body),
  });
  const data = await res.json().catch(() => ({}));
  if (!res.ok) throw new Error((data as any).error ?? `Request failed (${res.status})`);
  return data as T;
}

export const javaApi = {
  // ---- auth
  async login(email: string, password: string): Promise<ApiUser> {
    const r = await request<{ token: string; user: ApiUser }>("POST", "/auth/login", { email, password });
    localStorage.setItem(TOKEN_KEY, r.token);
    return r.user;
  },
  async logout(): Promise<void> {
    await request("POST", "/auth/logout").catch(() => undefined);
    localStorage.removeItem(TOKEN_KEY);
  },
  register: (data: Record<string, unknown>) => request<ApiUser>("POST", "/auth/register", data),
  me: () => request<ApiUser>("GET", "/auth/me"),

  // ---- users / NGOs
  getUsers: () => request<ApiUser[]>("GET", "/users"),
  verifyUser: (id: number, verified = true) => request<ApiUser>("PUT", `/users/${id}/verify`, { verified: String(verified) }),
  nearbyNgos: (lat: number, lng: number) =>
    request<Array<{ id: number; org_name: string; address: string; capacity_kg: number; distance_km: number }>>(
      "GET", `/ngos/nearby?lat=${lat}&lng=${lng}`),

  // ---- inventory
  getInventory: () => request<ApiInventoryItem[]>("GET", "/inventory"),
  getExpiring: (days = 5) => request<ApiInventoryItem[]>("GET", `/inventory/expiring?days=${days}`),
  addInventory: (item: Omit<ApiInventoryItem, "id" | "supermarket_id" | "status">) =>
    request<ApiInventoryItem>("POST", "/inventory", item),
  updateInventory: (id: number, item: Omit<ApiInventoryItem, "id" | "supermarket_id" | "status">) =>
    request<ApiInventoryItem>("PUT", `/inventory/${id}`, item),
  deleteInventory: (id: number) => request<{ success: boolean }>("DELETE", `/inventory/${id}`),

  // ---- donations
  getDonations: () => request<ApiDonation[]>("GET", "/donations"),
  createDonation: (data: {
    ngo_id: number; item_ids?: number[]; items?: Array<{ inventory_item_id: number; quantity: number }>;
    scheduled_date?: string; pickup_time?: string; route_type?: string;
  }) => request<ApiDonation>("POST", "/donations", data),
  updateDonationStatus: (id: number, status: string) =>
    request<ApiDonation>("PUT", `/donations/${id}/status`, { status }),

  // ---- deliveries
  getDeliveries: () => request<ApiDelivery[]>("GET", "/deliveries"),
  assignDriver: (id: number, driver_name: string, vehicle_number: string, eta_minutes: number) =>
    request<ApiDelivery>("PUT", `/deliveries/${id}`, { driver_name, vehicle_number, eta_minutes }),

  // ---- notifications
  getNotifications: () => request<ApiNotification[]>("GET", "/notifications"),
  markNotificationsRead: () => request<{ success: boolean }>("PUT", "/notifications/read"),

  // ---- admin
  getStats: () => request<Record<string, unknown>>("GET", "/stats"),
};
