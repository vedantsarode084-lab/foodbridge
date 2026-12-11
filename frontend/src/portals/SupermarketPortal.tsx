import React, { useState, useEffect } from 'react';
import { Routes, Route, useNavigate } from 'react-router-dom';
import { 
  Plus, 
  Trash2, 
  Search, 
  ChevronLeft, 
  ChevronRight, 
  AlertTriangle,
  PackageCheck,
  CalendarDays,
  MapPin,
  TrendingUp,
  ArrowRight
} from 'lucide-react';
import { User, InventoryItem, Donation, Delivery, ItemStatus } from '../types';
import { storage } from '../utils/storage';
import Shell from '../components/layout/Shell';
import Badge from '../components/ui/Badge';
import { motion, AnimatePresence } from 'motion/react';

export default function SupermarketPortal({ user, onLogout }: { user: User, onLogout: () => void }) {
  return (
    <Shell user={user} onLogout={onLogout}>
      <Routes>
        <Route index element={<Dashboard user={user} />} />
        <Route path="inventory" element={<Inventory user={user} />} />
        <Route path="donations" element={<Donations user={user} />} />
        <Route path="delivery" element={<DeliveryView user={user} />} />
        <Route path="history" element={<HistoryView user={user} />} />
        <Route path="settings" element={<SettingsView user={user} />} />
      </Routes>
    </Shell>
  );
}

function Dashboard({ user }: { user: User }) {
  const navigate = useNavigate();
  const items = storage.getInventory().filter(i => i.supermarket_id === user.id);
  const criticalItems = items.filter(i => i.status === 'critical');
  const nearExpiryCount = items.filter(i => i.status === 'near_expiry').length;
  
  const donations = storage.getDonations().filter(d => d.supermarket_id === user.id);
  const scheduledCount = donations.filter(d => d.status === 'confirmed').length;
  const totalDonated = donations.reduce((acc, d) => acc + (d.status === 'delivered' ? (Number(d.total_kg) || 0) : 0), 0);
  const ngosHelped = new Set(donations.filter(d => d.status === 'delivered').map(d => d.ngo_id)).size;

  return (
    <div className="space-y-8">
      {/* Alert Banner */}
      {criticalItems.length > 0 && (
        <motion.div 
          initial={{ opacity: 0, y: -20 }}
          animate={{ opacity: 1, y: 0 }}
          className="bg-[#FEE2E2] border border-[#EF4444] rounded-xl p-4 flex items-center justify-between shadow-sm"
        >
          <div className="flex items-center gap-4">
            <AlertTriangle className="w-5 h-5 text-[#EF4444]" />
            <div>
              <p className="text-[#EF4444] font-semibold text-sm">
                <strong>Action Required:</strong> {criticalItems.length} critical items expiring in 24 hours. Schedule a donation pickup now.
              </p>
            </div>
          </div>
          <button 
            onClick={() => navigate('/supermarket/donations')}
            className="px-4 py-2 bg-[#EF4444] hover:bg-red-600 text-white font-semibold rounded-lg transition-all text-sm shadow-sm"
          >
            Schedule Now
          </button>
        </motion.div>
      )}

      {/* Stats Grid */}
      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-5">
        {[
          { label: 'Critical Items', val: String(criticalItems.length).padStart(2, '0'), trend: 'Needs immediate attention' },
          { label: 'Donated (This Month)', val: `${totalDonated} kg`, trend: '↑ 12% vs last month', up: true },
          { label: 'NGOs Supported', val: String(ngosHelped).padStart(2, '0'), trend: 'Active this week' },
          { label: 'Carbon Offset', val: '1.2 Tons', trend: 'Equivalent to 50 trees', up: true },
        ].map((stat, i) => (
          <motion.div 
            key={i}
            initial={{ opacity: 0, y: 20 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ delay: i * 0.1 }}
            className="bg-white p-5 rounded-xl shadow-sm border border-[#E5E7EB]"
          >
            <p className="text-[#6B7280] text-[0.75rem] font-bold uppercase tracking-wider mb-2">{stat.label}</p>
            <p className="text-2xl font-bold text-[#111827]">{stat.val}</p>
            <p className={`text-[0.75rem] mt-1 font-medium ${stat.up ? 'text-[#059669]' : 'text-[#6B7280]'}`}>{stat.trend}</p>
          </motion.div>
        ))}
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
        {/* Recent Donations */}
        <div className="bg-white rounded-xl shadow-sm border border-[#E5E7EB] flex flex-col overflow-hidden">
          <div className="p-5 border-b border-[#E5E7EB] flex justify-between items-center">
            <h3 className="font-semibold text-[#111827]">Current Inventory</h3>
            <button className="text-xs font-semibold text-[#059669]">View Full List</button>
          </div>
          <div className="overflow-x-auto">
            <table className="w-full border-collapse text-[0.875rem]">
              <thead>
                <tr>
                  <th className="text-left py-3 px-5 bg-[#F9FAFB] text-[#6B7280] font-semibold border-b border-[#E5E7EB]">Item Name</th>
                  <th className="text-left py-3 px-5 bg-[#F9FAFB] text-[#6B7280] font-semibold border-b border-[#E5E7EB]">Category</th>
                  <th className="text-left py-3 px-5 bg-[#F9FAFB] text-[#6B7280] font-semibold border-b border-[#E5E7EB]">Qty</th>
                  <th className="text-left py-3 px-5 bg-[#F9FAFB] text-[#6B7280] font-semibold border-b border-[#E5E7EB]">Status</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-[#E5E7EB]">
                {items.slice(0, 6).map((item) => (
                  <tr key={item.id} className="hover:bg-slate-50/50 transition-all">
                    <td className="py-3 px-5 font-medium text-[#111827]">{item.item_name}</td>
                    <td className="py-3 px-5 text-[#6B7280]">{item.category}</td>
                    <td className="py-3 px-5 text-[#111827]">{item.quantity} {item.unit}</td>
                    <td className="py-3 px-5">
                      <Badge variant={item.status === 'critical' ? 'red' : item.status === 'near_expiry' ? 'amber' : 'emerald'}>
                        {item.status.replace('_', ' ')}
                      </Badge>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>

        {/* Live Tracking / Activity Map */}
        <div className="bg-white rounded-xl shadow-sm border border-[#E5E7EB] flex flex-col overflow-hidden min-h-[400px]">
          <div className="p-5 border-b border-[#E5E7EB] flex justify-between items-center">
            <h3 className="font-semibold text-[#111827]">Donation Impact</h3>
            <Badge variant="emerald">Live</Badge>
          </div>
          <div className="flex-1 bg-[#F3F4F6] relative p-6 flex flex-col items-center justify-center text-[#6B7280] italic">
            <div className="absolute inset-0 opacity-20" style={{ backgroundImage: 'radial-gradient(circle at 2px 2px, #d1d5db 1px, transparent 0)', backgroundSize: '24px 24px' }}></div>
            <div className="bg-white p-6 rounded-xl border border-[#E5E7EB] relative z-10 w-full max-w-sm">
              <div className="flex justify-between items-center mb-4">
                <span className="font-bold text-[#111827]">Active Partners</span>
                <span className="text-xs bg-[#10B9811A] text-[#059669] px-2 py-1 rounded-full font-bold">8 NGOS</span>
              </div>
              <div className="space-y-4">
                <div className="flex items-center gap-3">
                  <div className="w-2 h-2 rounded-full bg-[#10B981]"></div>
                  <div className="flex-1 flex justify-between text-xs">
                    <span className="text-[#6B7280]">Total Distribution</span>
                    <span className="font-bold text-[#111827]">428 kg</span>
                  </div>
                </div>
                <div className="w-full h-1 bg-[#F3F4F6] rounded-full overflow-hidden">
                  <div className="w-3/4 h-full bg-[#10B981]"></div>
                </div>
              </div>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}

// Sub-components will be defined bit by bit or I can put them in the same file if not too long.
// I will create separate files for more complex view to keep things clean.
import HandHeart from 'lucide-react/dist/esm/icons/hand-heart';
import Inventory from './SupermarketInventory';
import Donations from './SupermarketDonations';
import DeliveryView from './SupermarketDelivery';
import HistoryView, { SupermarketSettings as SettingsView } from './SupermarketHistory';
