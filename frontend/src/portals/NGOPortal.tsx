import React, { useState, useEffect } from 'react';
import { Routes, Route, useNavigate } from 'react-router-dom';
import { 
  HandHeart, 
  MapPin, 
  Clock, 
  Truck, 
  TrendingUp, 
  BarChart2, 
  CheckCircle2,
  Calendar,
  AlertCircle
} from 'lucide-react';
import { User, Donation, Delivery } from '../types';
import { storage } from '../utils/storage';
import Shell from '../components/layout/Shell';
import Badge from '../components/ui/Badge';
import { motion, AnimatePresence } from 'motion/react';
import AvailableDonations from './NGOAvailable';
import NGOScheduled, { NGODelivery, NGOImpact } from './NGOScheduled';
import { SupermarketSettings as NGOSettings } from './SupermarketHistory';

export default function NGOPortal({ user, onLogout }: { user: User, onLogout: () => void }) {
  return (
    <Shell user={user} onLogout={onLogout}>
      <Routes>
        <Route index element={<NGODashboard user={user} />} />
        <Route path="available" element={<AvailableDonations user={user} />} />
        <Route path="scheduled" element={<NGOScheduled user={user} />} />
        <Route path="delivery" element={<NGODelivery user={user} />} />
        <Route path="impact" element={<NGOImpact user={user} />} />
        <Route path="settings" element={<NGOSettings user={user} />} />
      </Routes>
    </Shell>
  );
}

function NGODashboard({ user }: { user: User }) {
  const navigate = useNavigate();
  const allDonations = storage.getDonations();
  const myDonations = allDonations.filter(d => d.ngo_id === user.id);
  
  const incoming = myDonations.filter(d => ['confirmed', 'awaiting_pickup', 'picked_up', 'in_transit', 'delayed'].includes(d.status)).length;
  const foodReceived = myDonations.filter(d => d.status === 'delivered').reduce((acc, d) => acc + (Number(d.total_kg) || 0), 0);
  const mealsServed = user.meals_served || Math.round(foodReceived * 4);
  const activeDonors = new Set(myDonations.map(d => d.supermarket_id)).size;

  const pendingOffers = myDonations.filter(d => d.status === 'pending');

  return (
    <div className="space-y-8">
      {/* Stats Grid */}
      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-5">
        {[
          { label: 'Incoming', val: String(incoming).padStart(2, '0'), trend: 'Active deliveries' },
          { label: 'Meals Served', val: String(mealsServed).padStart(2, '0'), trend: '↑ 8% this week', up: true },
          { label: 'Food Received', val: `${foodReceived} kg`, trend: 'Last 30 days', up: true },
          { label: 'Active Donors', val: String(activeDonors).padStart(2, '0'), trend: 'Supporting partners' },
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

      <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
        {/* Incoming Deliveries */}
        <div className="lg:col-span-2 bg-white rounded-xl shadow-sm border border-[#E5E7EB] overflow-hidden">
          <div className="p-5 border-b border-[#E5E7EB] flex justify-between items-center bg-[#F9FAFB]">
            <h3 className="font-semibold text-[#111827]">Incoming Deliveries</h3>
            <button 
              onClick={() => navigate('/ngo/delivery')}
              className="text-xs font-semibold text-[#059669]"
            >
              View All
            </button>
          </div>
          <div className="divide-y divide-[#E5E7EB]">
            {myDonations.filter(d => ['confirmed', 'awaiting_pickup', 'picked_up', 'in_transit', 'delayed'].includes(d.status)).length === 0 ? (
              <div className="p-10 text-center text-[#6B7280]">
                <p className="text-sm">No incoming deliveries at the moment</p>
              </div>
            ) : (
              myDonations.filter(d => ['confirmed', 'awaiting_pickup', 'picked_up', 'in_transit', 'delayed'].includes(d.status)).slice(0, 5).map((d) => {
                const donor = storage.getUsers().find(u => u.id === d.supermarket_id);
                return (
                  <div key={d.id} className="p-4 flex items-center justify-between hover:bg-[#F9FAFB] transition-all">
                    <div className="flex items-center gap-3">
                      <div className="w-9 h-9 bg-[#10B9811A] text-[#059669] rounded-lg flex items-center justify-center font-bold">
                        {donor?.org_name.charAt(0)}
                      </div>
                      <div>
                        <p className="font-semibold text-[#111827] text-sm">{donor?.org_name}</p>
                        <p className="text-[0.75rem] text-[#6B7280]">Payload: {d.total_kg} kg</p>
                      </div>
                    </div>
                    <Badge variant={
                      d.status === 'delayed' ? 'red' : 
                      d.status === 'in_transit' ? 'amber' : 
                      d.status === 'awaiting_pickup' ? 'amber' : 'blue'
                    }>
                      {d.status.replace('_', ' ')}
                    </Badge>
                  </div>
                );
              })
            )}
          </div>
        </div>

        {/* Nearby Offers */}
        <div className="bg-white rounded-xl shadow-sm border border-[#E5E7EB] overflow-hidden">
          <div className="p-5 border-b border-[#E5E7EB] flex justify-between items-center bg-[#10B9811A]">
            <h3 className="font-semibold text-[#111827]">New Offers</h3>
            <Badge variant="emerald">{pendingOffers.length} New</Badge>
          </div>
          <div className="p-4 space-y-3">
            {pendingOffers.length === 0 ? (
              <div className="p-8 text-center text-[#6B7280] text-sm">
                No pending offers nearby
              </div>
            ) : (
              pendingOffers.slice(0, 3).map((offer) => {
                const donor = storage.getUsers().find(u => u.id === offer.supermarket_id);
                return (
                  <div key={offer.id} className="p-4 rounded-xl border border-[#E5E7EB] bg-white hover:border-[#10B981] transition-all group">
                    <p className="font-semibold text-[#111827] mb-1">{donor?.org_name}</p>
                    <div className="flex justify-between items-end">
                      <p className="text-[0.75rem] text-[#6B7280]">{offer.total_kg}kg • {offer.items.length} items</p>
                      <button 
                        onClick={() => navigate('/ngo/available')}
                        className="text-[0.7rem] font-bold text-[#059669] px-2 py-1 rounded-lg bg-[#10B9811A] group-hover:bg-[#059669] group-hover:text-white transition-all"
                      >
                        Accept
                      </button>
                    </div>
                  </div>
                );
              })
            )}
            <button 
              onClick={() => navigate('/ngo/available')}
              className="w-full py-2.5 text-xs font-semibold text-[#6B7280] hover:text-[#059669] border border-dashed border-[#E5E7EB] rounded-lg mt-2"
            >
              See All Available
            </button>
          </div>
        </div>
      </div>
    </div>
  );
}
