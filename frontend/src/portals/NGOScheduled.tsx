import React, { useState, useEffect } from 'react';
import { Truck, MapPin, Clock, Calendar, CheckCircle2, ChevronRight, HandHeart, Navigation, AlertCircle } from 'lucide-react';
import { User, Donation } from '../types';
import { storage } from '../utils/storage';
import Badge from '../components/ui/Badge';
import AppMap from '../components/Map';
import { motion } from 'motion/react';

export default function NGOScheduled({ user }: { user: User }) {
  const [pickups, setPickups] = useState<Donation[]>([]);
  const [selected, setSelected] = useState<Donation | null>(null);

  useEffect(() => {
    const all = storage.getDonations();
    const mine = all.filter(d => d.ngo_id === user.id && d.status === 'confirmed');
    setPickups(mine);
    if (mine.length > 0 && !selected) setSelected(mine[0]);
  }, [user.id]);

  return (
    <div className="grid grid-cols-1 lg:grid-cols-3 gap-8">
      <div className="lg:col-span-1 space-y-6">
        <h3 className="text-xl font-bold text-slate-800">Confirmed Pickups</h3>
        <div className="space-y-4">
          {pickups.map(d => {
            const donor = storage.getUsers().find(u => u.id === d.supermarket_id);
            return (
              <button
                key={d.id}
                onClick={() => setSelected(d)}
                className={`w-full p-4 rounded-xl border-2 text-left transition-all ${
                  selected?.id === d.id ? 'border-[#10B981] bg-[#10B9811A] shadow-sm' : 'border-[#E5E7EB] bg-white hover:border-[#10B981]'
                }`}
              >
                <div className="flex justify-between items-start mb-3">
                  <Badge variant="emerald">Confirmed</Badge>
                  <span className="text-[0.75rem] font-semibold text-[#6B7280]">ID: #{d.id.toString().slice(-4)}</span>
                </div>
                <h4 className="font-bold text-[#111827] mb-1">{donor?.org_name}</h4>
                <div className="flex items-center gap-2 text-[0.75rem] font-medium text-[#6B7280]">
                  <Clock className="w-3.5 h-3.5" /> Pickup: {d.pickup_time || '2 PM'}
                </div>
              </button>
            );
          })}
          {pickups.length === 0 && (
            <div className="p-10 text-center text-[#6B7280] bg-white rounded-xl border-2 border-dashed border-[#E5E7EB]">
              <Calendar className="w-10 h-10 mx-auto mb-2 opacity-10" />
              <p className="font-semibold">No upcoming pickups</p>
            </div>
          )}
        </div>
      </div>

      <div className="lg:col-span-2 space-y-6">
        {selected ? (
          <motion.div initial={{ opacity: 0, x: 20 }} animate={{ opacity: 1, x: 0 }} className="space-y-6">
            <div className="bg-white p-5 rounded-xl shadow-sm border border-[#E5E7EB]">
              <div className="flex justify-between items-center mb-6">
                <div>
                  <p className="text-[0.75rem] font-bold text-[#6B7280] uppercase tracking-wider mb-2">Donor Information</p>
                  <h4 className="text-xl font-bold text-[#111827]">
                    {storage.getUsers().find(u => u.id === selected.supermarket_id)?.org_name}
                  </h4>
                </div>
                <div className="text-right">
                  <p className="text-[0.75rem] font-bold text-[#6B7280] uppercase tracking-wider mb-2">Contact</p>
                  <p className="font-bold text-[#059669]">
                    {storage.getUsers().find(u => u.id === selected.supermarket_id)?.contact}
                  </p>
                </div>
              </div>
              <div className="p-4 bg-[#F9FAFB] rounded-lg border border-[#E5E7EB] flex items-center gap-4">
                <MapPin className="text-[#10B981] w-5 h-5 flex-shrink-0" />
                <p className="text-sm font-medium text-[#374151]">
                  {storage.getUsers().find(u => u.id === selected.supermarket_id)?.address}
                </p>
              </div>

              <div className="pt-4 border-t border-slate-100">
                <button 
                  onClick={() => {
                    const all = storage.getDonations();
                    const updated = all.map(d => d.id === selected.id ? { ...d, status: 'picked_up' as any } : d);
                    storage.saveDonations(updated);
                    storage.addNotification({
                      user_id: selected.supermarket_id,
                      message: `${user.org_name} has started collection for donation #${selected.id.toString().slice(-4)}`,
                      type: 'info'
                    });
                    window.location.reload();
                  }}
                  className="w-full py-4 bg-amber-500 hover:bg-amber-600 text-white font-bold rounded-2xl shadow-lg transition-all flex items-center justify-center gap-3"
                >
                  <Truck className="w-6 h-6" /> Start Collection
                </button>
              </div>
            </div>

            <div className="h-[400px] border border-[#E5E7EB] rounded-xl overflow-hidden shadow-sm">
              <AppMap 
                origin={[user.latitude!, user.longitude!]} 
                destination={[storage.getUsers().find(u => u.id === selected.supermarket_id)?.latitude!, storage.getUsers().find(u => u.id === selected.supermarket_id)?.longitude!]}
                originLabel={user.org_name}
                destLabel="Supermarket"
              />
            </div>
          </motion.div>
        ) : (
          <div className="h-full flex items-center justify-center p-12 bg-white rounded-3xl border-2 border-dashed border-slate-100 text-slate-400">
            <div className="text-center">
              <HandHeart className="w-16 h-16 mx-auto mb-4 opacity-5" />
              <p className="text-lg font-bold">Select a scheduled pickup to see details</p>
            </div>
          </div>
        )}
      </div>
    </div>
  );
}

export function NGODelivery({ user }: { user: User }) {
  const [active, setActive] = useState<Donation[]>([]);
  const [selected, setSelected] = useState<Donation | null>(null);

  useEffect(() => {
    const all = storage.getDonations();
    const mine = all.filter(d => d.ngo_id === user.id && ['awaiting_pickup', 'picked_up', 'in_transit', 'delayed'].includes(d.status));
    setActive(mine);
    if (mine.length > 0 && !selected) setSelected(mine[0]);
  }, [user.id]);

  const confirmReceipt = (type: 'delivered' | 'partial_delivery' = 'delivered') => {
    if (!selected) return;
    const all = storage.getDonations();
    const updated = all.map(d => d.id === selected.id ? { ...d, status: type as any } : d);
    storage.saveDonations(updated);
    
    // Update NGO stats
    const users = storage.getUsers();
    const multiplier = type === 'partial_delivery' ? 0.7 : 1; // Assume 70% if partial for stats
    const updatedUsers = users.map(u => u.id === user.id ? { ...u, meals_served: (u.meals_served || 0) + (selected.total_kg * 4 * multiplier) } : u);
    storage.saveUsers(updatedUsers);

    // Notify Supermarket
    storage.addNotification({
      user_id: selected.supermarket_id,
      message: `${type === 'delivered' ? 'Full' : 'Partial'} delivery successfully received by ${user.org_name}. Total: ${selected.total_kg}kg`,
      type: type === 'delivered' ? 'success' : 'warning'
    });

    window.location.reload(); // Quick refresh to update state
  };

  return (
    <div className="grid grid-cols-1 lg:grid-cols-3 gap-8">
      <div className="lg:col-span-1 space-y-6">
        <h3 className="text-xl font-bold text-slate-800">Incoming Deliveries</h3>
        <div className="space-y-4">
          {active.map(d => {
            const donor = storage.getUsers().find(u => u.id === d.supermarket_id);
            return (
              <button
                key={d.id}
                onClick={() => setSelected(d)}
                className={`w-full p-5 rounded-3xl border-2 text-left transition-all ${
                  selected?.id === d.id ? 'border-amber-500 bg-amber-50 shadow-md' : 'border-slate-100 bg-white hover:border-amber-200'
                }`}
              >
                <Badge variant={
                  d.status === 'delayed' ? 'red' : 
                  d.status === 'awaiting_pickup' ? 'amber' : 'amber'
                }>
                  {d.status.replace('_', ' ')}
                </Badge>
                <h4 className="font-black text-slate-800 mt-3 mb-1">{donor?.org_name}</h4>
                <p className="text-xs text-slate-500 font-medium">Tracking Payload: {d.total_kg} kg</p>
              </button>
            );
          })}
          {active.length === 0 && (
            <div className="p-12 text-center text-slate-400 bg-white rounded-3xl border-2 border-dashed border-slate-100">
              <Truck className="w-12 h-12 mx-auto mb-2 opacity-10" />
              <p className="font-bold">No incoming deliveries</p>
            </div>
          )}
        </div>
      </div>

      <div className="lg:col-span-2 space-y-6">
        {selected ? (
          <div className="space-y-6">
            <div className="bg-white p-8 rounded-3xl shadow-sm border border-slate-200">
              <div className="flex justify-between items-center mb-8">
                <div>
                  <Badge variant={
                    selected.status === 'delayed' ? 'red' : 
                    selected.status === 'awaiting_pickup' ? 'amber' : 'amber'
                  }>
                    {selected.status.replace('_', ' ')}
                  </Badge>
                  <h4 className="text-2xl font-black text-slate-800 mt-2">Donation Logistics</h4>
                  {/* Items summary */}
                  <div className="pt-4 border-t border-[#F3F4F6]">
                    <p className="text-[10px] font-black text-slate-400 uppercase mb-2 tracking-widest">Included Items</p>
                    <p className="text-xs text-slate-600 leading-relaxed font-medium">
                      {selected.item_details || "Food rescue package"}
                    </p>
                  </div>
                </div>
              </div>

              <div className="flex flex-col sm:flex-row gap-4">
                <button 
                  onClick={() => confirmReceipt('delivered')}
                  className="flex-1 py-4 bg-[#10B981] hover:bg-emerald-600 text-white font-bold rounded-2xl shadow-lg transition-all flex items-center justify-center gap-2"
                >
                  <CheckCircle2 className="w-6 h-6" /> Full Receipt
                </button>
                <button 
                  onClick={() => confirmReceipt('partial_delivery')}
                  className="flex-1 py-4 bg-amber-500 hover:bg-amber-600 text-white font-bold rounded-2xl shadow-lg transition-all flex items-center justify-center gap-2"
                >
                  <AlertCircle className="w-6 h-6" /> Partial Receipt
                </button>
                <button className="px-6 py-4 bg-red-50 hover:bg-red-100 text-red-600 font-bold rounded-2xl transition-all">
                  Raise Issue
                </button>
              </div>
            </div>

            <div className="h-[400px] border border-slate-200 rounded-3xl overflow-hidden shadow-2xl">
              <AppMap 
                origin={[user.latitude!, user.longitude!]} 
                destination={[storage.getUsers().find(u => u.id === selected.supermarket_id)?.latitude!, storage.getUsers().find(u => u.id === selected.supermarket_id)?.longitude!]}
                originLabel={user.org_name}
                destLabel="Origin Supermarket"
              />
            </div>
          </div>
        ) : (
          <div className="h-full flex items-center justify-center p-12 bg-white rounded-3xl border-2 border-dashed border-slate-100 text-slate-400">
             <div className="text-center">
              <Navigation className="w-16 h-16 mx-auto mb-4 opacity-5" />
              <p className="text-lg font-bold">Donation location details will appear here</p>
            </div>
          </div>
        )}
      </div>
    </div>
  );
}

import { BarChart, Bar, XAxis, YAxis, CartesianGrid, Tooltip, ResponsiveContainer, PieChart, Pie, Cell } from 'recharts';

export function NGOImpact({ user }: { user: User }) {
  const myDonations = storage.getDonations().filter(d => d.ngo_id === user.id);
  const foodReceived = myDonations.filter(d => d.status === 'delivered').reduce((acc, d) => acc + (Number(d.total_kg) || 0), 0);
  const mealsServed = Number(user.meals_served) || Math.round(foodReceived * 4) || 0;

  const data = [
    { month: 'Jan', kg: 420 },
    { month: 'Feb', kg: 380 },
    { month: 'Mar', kg: 510 },
    { month: 'Apr', kg: 460 },
    { month: 'May', kg: 390 },
    { month: 'Jun', kg: 580 },
  ];

  const categories = [
    { name: 'Bakery', value: 400 },
    { name: 'Dairy', value: 300 },
    { name: 'Produce', value: 300 },
    { name: 'Packaged', value: 200 },
  ];

  const COLORS = ['#10B981', '#F59E0B', '#3B82F6', '#8B5CF6'];

  return (
    <div className="space-y-8">
      <div>
        <h2 className="text-2xl font-black text-slate-800 tracking-tight">Community Impact</h2>
        <p className="text-slate-500 font-medium">Visualizing your food rescue achievements</p>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-2 gap-8">
                <div className="bg-white p-6 rounded-xl shadow-sm border border-[#E5E7EB]">
                  <h3 className="text-[1.1rem] font-bold text-[#111827] mb-8 border-b border-[#F9FAFB] pb-4">Monthly Food Received (KG)</h3>
                  <div className="h-[300px]">
                    <ResponsiveContainer width="100%" height="100%">
                      <BarChart data={data}>
                        <CartesianGrid strokeDasharray="3 3" vertical={false} stroke="#E5E7EB" />
                        <XAxis dataKey="month" border={false} axisLine={false} tickLine={false} tick={{ fontSize: 12, fontWeight: 600, fill: '#6B7280' }} dy={10} />
                        <YAxis border={false} axisLine={false} tickLine={false} tick={{ fontSize: 12, fontWeight: 600, fill: '#6B7280' }} dx={-10} />
                        <Tooltip 
                          cursor={{ fill: '#F9FAFB' }}
                          contentStyle={{ borderRadius: '12px', border: '1px solid #E5E7EB', boxShadow: '0 1px 3px rgba(0,0,0,0.05)' }}
                        />
                        <Bar dataKey="kg" fill="#10B981" radius={[4, 4, 0, 0]} />
                      </BarChart>
                    </ResponsiveContainer>
                  </div>
                </div>

                <div className="bg-white p-6 rounded-xl shadow-sm border border-[#E5E7EB]">
                  <h3 className="text-[1.1rem] font-bold text-[#111827] mb-8 border-b border-[#F9FAFB] pb-4">Food Category Breakdown</h3>
                  <div className="h-[300px] flex items-center">
                    <ResponsiveContainer width="100%" height="100%">
                      <PieChart>
                        <Pie
                          data={categories}
                          cx="50%"
                          cy="50%"
                          innerRadius={60}
                          outerRadius={100}
                          paddingAngle={5}
                          dataKey="value"
                        >
                          {categories.map((entry, index) => (
                            <Cell key={`cell-${index}`} fill={COLORS[index % COLORS.length]} />
                          ))}
                        </Pie>
                        <Tooltip />
                      </PieChart>
                    </ResponsiveContainer>
                    <div className="space-y-3 pr-8">
                      {categories.map((c, i) => (
                        <div key={i} className="flex items-center gap-3">
                          <div className="w-2.5 h-2.5 rounded-full" style={{ backgroundColor: COLORS[i] }} />
                          <span className="text-[0.75rem] font-bold text-[#6B7280] uppercase tracking-wider">{c.name}</span>
                        </div>
                      ))}
                    </div>
                  </div>
                </div>
              </div>

              <div className="bg-[#10B981] p-10 rounded-xl text-white flex flex-col items-center justify-center text-center shadow-sm">
                <h4 className="text-4xl font-bold mb-2 tracking-tight">
                  {mealsServed}
                </h4>
                <p className="text-emerald-50/80 font-bold uppercase tracking-wider text-[0.75rem] mb-6">Total Meals Provided To Community</p>
                <div className="w-16 h-1 bg-white/20 rounded-full" />
              </div>
    </div>
  );
}

