
export type UserRole = 'supermarket' | 'ngo' | 'admin';

export interface User {
  id: number;
  email: string;
  password?: string;
  role: UserRole;
  org_name: string;
  address?: string;
  contact?: string;
  is_verified: boolean;
  latitude?: number;
  longitude?: number;
  capacity_kg?: number;
  meals_served?: number;
  is_active?: boolean;
}

export type ItemStatus = 'critical' | 'near_expiry' | 'fresh';

export interface InventoryItem {
  id: number;
  supermarket_id: number;
  item_name: string;
  category: string;
  quantity: number;
  unit: string;
  expiry_date: string;
  status: ItemStatus;
}

export type DonationStatus = 'pending' | 'confirmed' | 'cancelled' | 'awaiting_pickup' | 'picked_up' | 'in_transit' | 'delayed' | 'delivered' | 'partial_delivery';

export interface Donation {
  id: number;
  supermarket_id: number;
  ngo_id: number;
  items: number[]; // Array of inventory item IDs
  item_details?: string; // Stringified details for display
  total_kg: number;
  status: DonationStatus;
  scheduled_date: string;
  pickup_time?: string;
  route_type?: 'fastest' | 'shortest' | 'avoid_traffic';
  estimated_time?: number;
  distance_km?: number;
  created_at: string;
}

export interface Delivery {
  id: number;
  donation_id: number;
  status: 'scheduled' | 'picked_up' | 'in_transit' | 'delivered';
  driver_name: string;
  vehicle_number: string;
  eta_minutes: number;
  updated_at: string;
}

export interface Notification {
  id: number;
  user_id: number;
  message: string;
  type: 'info' | 'warning' | 'success';
  read: boolean;
  created_at: string;
}
