import { User, InventoryItem, Donation, Delivery, Notification, ItemStatus } from '../types';

const INITIAL_USERS: User[] = [
  { id: 1, email: "freshmart@example.com", password: "password123", role: "supermarket", org_name: "Fresh Mart Nagpur", address: "Sitabuldi, Nagpur", contact: "9823456701", is_verified: true, latitude: 21.1466, longitude: 79.0810 },
  { id: 2, email: "dailyneeds@example.com", password: "password123", role: "supermarket", org_name: "Daily Needs", address: "Dharampeth, Nagpur", contact: "9823456702", is_verified: true, latitude: 21.1355, longitude: 79.0756 },
  { id: 3, email: "bakeryplus@example.com", password: "password123", role: "supermarket", org_name: "Bakery Plus", address: "Ramdaspeth, Nagpur", contact: "9823456703", is_verified: true, latitude: 21.1432, longitude: 79.0897 },
  { id: 4, email: "roti@example.com", password: "password123", role: "ngo", org_name: "Roti Foundation", address: "Gandhi Nagar, Nagpur", contact: "9823456704", is_verified: true, latitude: 21.1523, longitude: 79.0935, capacity_kg: 200, meals_served: 3200 },
  { id: 5, email: "foodbank@example.com", password: "password123", role: "ngo", org_name: "Nagpur Food Bank", address: "Kamptee Road, Nagpur", contact: "9823456705", is_verified: true, latitude: 21.1678, longitude: 79.1023, capacity_kg: 150, meals_served: 2100 },
  { id: 6, email: "aahar@example.com", password: "password123", role: "ngo", org_name: "Aahar Seva Trust", address: "Wathoda, Nagpur", contact: "9823456706", is_verified: true, latitude: 21.1089, longitude: 79.1234, capacity_kg: 100, meals_served: 1500 },
  { id: 7, email: "admin@foodbridge.com", password: "password123", role: "admin", org_name: "FoodBridge Admin", is_verified: true }
];

const getTodayAtOffset = (days: number) => {
  const d = new Date();
  d.setDate(d.getDate() + days);
  return d.toISOString().split('T')[0];
};

const INITIAL_INVENTORY: InventoryItem[] = [
  { id: 1, supermarket_id: 1, item_name: "Whole Wheat Bread", category: "Bakery", quantity: 15, unit: "kg", expiry_date: getTodayAtOffset(1), status: "critical" },
  { id: 2, supermarket_id: 1, item_name: "Full Cream Milk", category: "Dairy", quantity: 20, unit: "liters", expiry_date: getTodayAtOffset(2), status: "critical" },
  { id: 3, supermarket_id: 1, item_name: "Fresh Paneer", category: "Dairy", quantity: 8, unit: "kg", expiry_date: getTodayAtOffset(3), status: "near_expiry" },
  { id: 4, supermarket_id: 1, item_name: "Mixed Vegetables", category: "Produce", quantity: 25, unit: "kg", expiry_date: getTodayAtOffset(4), status: "near_expiry" },
  { id: 5, supermarket_id: 1, item_name: "Curd", category: "Dairy", quantity: 12, unit: "kg", expiry_date: getTodayAtOffset(5), status: "near_expiry" },
  { id: 6, supermarket_id: 1, item_name: "Fruit Cake", category: "Bakery", quantity: 6, unit: "kg", expiry_date: getTodayAtOffset(10), status: "fresh" }
];

export const calculateItemStatus = (expiryDate: string): ItemStatus => {
  const today = new Date();
  const expiry = new Date(expiryDate);
  const diffTime = expiry.getTime() - today.getTime();
  const diffDays = Math.ceil(diffTime / (1000 * 60 * 60 * 24));

  if (diffDays <= 2) return 'critical';
  if (diffDays <= 5) return 'near_expiry';
  return 'fresh';
};

export const storage = {
  getUsers: (): User[] => {
    const data = localStorage.getItem('FB_USERS');
    if (!data) {
      localStorage.setItem('FB_USERS', JSON.stringify(INITIAL_USERS));
      return INITIAL_USERS;
    }
    return JSON.parse(data);
  },
  saveUsers: (users: User[]) => localStorage.setItem('FB_USERS', JSON.stringify(users)),

  getInventory: (): InventoryItem[] => {
    const data = localStorage.getItem('FB_INVENTORY');
    let items: InventoryItem[] = [];
    if (!data) {
      items = INITIAL_INVENTORY;
      localStorage.setItem('FB_INVENTORY', JSON.stringify(items));
    } else {
      items = JSON.parse(data);
    }
    // Auto recalculate status
    const updatedItems = items.map(item => ({
      ...item,
      status: calculateItemStatus(item.expiry_date)
    }));
    return updatedItems;
  },
  saveInventory: (items: InventoryItem[]) => localStorage.setItem('FB_INVENTORY', JSON.stringify(items)),

  getDonations: (): Donation[] => {
    const data = localStorage.getItem('FB_DONATIONS');
    return data ? JSON.parse(data) : [];
  },
  saveDonations: (donations: Donation[]) => localStorage.setItem('FB_DONATIONS', JSON.stringify(donations)),

  getDeliveries: (): Delivery[] => {
    const data = localStorage.getItem('FB_DELIVERIES');
    return data ? JSON.parse(data) : [];
  },
  saveDeliveries: (deliveries: Delivery[]) => localStorage.setItem('FB_DELIVERIES', JSON.stringify(deliveries)),

  getNotifications: (userId: number): Notification[] => {
    const data = localStorage.getItem('FB_NOTIFICATIONS');
    const all: Notification[] = data ? JSON.parse(data) : [];
    return all.filter(n => n.user_id === userId);
  },
  addNotification: (notification: Omit<Notification, 'id' | 'created_at' | 'read'>) => {
    const data = localStorage.getItem('FB_NOTIFICATIONS');
    const all: Notification[] = data ? JSON.parse(data) : [];
    const newNotif: Notification = {
      ...notification,
      id: Date.now(),
      created_at: new Date().toISOString(),
      read: false
    };
    all.push(newNotif);
    localStorage.setItem('FB_NOTIFICATIONS', JSON.stringify(all));
  },
  markNotificationsAsRead: (userId: number) => {
    const data = localStorage.getItem('FB_NOTIFICATIONS');
    const all: Notification[] = data ? JSON.parse(data) : [];
    const updated = all.map(n => n.user_id === userId ? { ...n, read: true } : n);
    localStorage.setItem('FB_NOTIFICATIONS', JSON.stringify(updated));
  },

  getCurrentUser: (): User | null => {
    const data = localStorage.getItem('FB_CURRENT_USER');
    return data ? JSON.parse(data) : null;
  },
  setCurrentUser: (user: User | null) => {
    if (user) {
      localStorage.setItem('FB_CURRENT_USER', JSON.stringify(user));
    } else {
      localStorage.removeItem('FB_CURRENT_USER');
    }
  }
};
