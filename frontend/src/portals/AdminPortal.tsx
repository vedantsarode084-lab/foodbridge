import React, { useState, useEffect } from 'react';
import { Routes, Route, useNavigate } from 'react-router-dom';
import { 
  Users, 
  HandHeart, 
  ShieldCheck, 
  TrendingUp, 
  Search, 
  Check, 
  X, 
  Activity,
  LineChart as LucideLineChart,
  BarChart2,
  PieChart as LucidePieChart
} from 'lucide-react';
import { User, Donation, UserRole } from '../types';
import { storage } from '../utils/storage';
import Shell from '../components/layout/Shell';
import Badge from '../components/ui/Badge';
import { motion } from 'motion/react';
import { 
  LineChart, Line, XAxis, YAxis, CartesianGrid, Tooltip, ResponsiveContainer, 
  BarChart, Bar, PieChart, Pie, Cell 
} from 'recharts';

export default function AdminPortal({ user, onLogout }: { user: User, onLogout: () => void }) {
  return (
    <Shell user={user} onLogout={onLogout}>
      <Routes>
        <Route index element={<AdminOverview />} />
        <Route path="users" element={<AdminUsers />} />
        <Route path="donations" element={<AdminDonations />} />
        <Route path="delivery" element={<AdminDelivery />} />
        <Route path="analytics" element={<AdminAnalytics />} />
        <Route path="settings" element={<AdminSettings user={user} />} />
      </Routes>
    </Shell>
  );
}

function AdminOverview() {
  const users = storage.getUsers();
  const donations = storage.getDonations();
  
  const stats = [
    { label: 'Total Users', val: users.length, icon: Users, color: 'blue' },
    { label: 'Total Donations', val: donations.length, icon: HandHeart, color: 'emerald' },
    { label: 'KG Saved', val: `${donations.reduce((acc, d) => acc + (Number(d.total_kg) || 0), 0)}kg`, icon: TrendingUp, color: 'amber' },
    { label: 'Active NGOs', val: users.filter(u => u.role === 'ngo').length, icon: ShieldCheck, color: 'purple' },
  ];

  const chartData = [
    { name: 'W1', donations: 5 },
    { name: 'W2', donations: 12 },
    { name: 'W3', donations: 8 },
    { name: 'W4', donations: 24 },
    { name: 'W5', donations: 18 },
    { name: 'W6', donations: 32 },
  ];

  return (
    <div className="space-y-8">
      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-6">
        {stats.map((s, i) => (
          <div key={i} className="bg-white p-5 rounded-xl border border-[#E5E7EB] shadow-sm">
            <div className={`w-12 h-12 rounded-lg mb-4 flex items-center justify-center bg-${s.color}-50 text-${s.color}-600`}>
              <s.icon className="w-6 h-6" />
            </div>
            <p className="text-[0.75rem] font-bold text-[#6B7280] uppercase tracking-wider mb-2">{s.label}</p>
            <p className="text-2xl font-bold text-[#111827]">{s.val}</p>
          </div>
        ))}
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-3 gap-8">
        <div className="lg:col-span-2 bg-white p-6 rounded-xl border border-[#E5E7EB] shadow-sm">
          <div className="flex justify-between items-center mb-8 pb-4 border-b border-[#F9FAFB]">
            <h3 className="text-xl font-bold text-[#111827]">Donation Growth</h3>
            <Badge variant="emerald">Live Data</Badge>
          </div>
          <div className="h-[300px]">
            <ResponsiveContainer width="100%" height="100%">
              <LineChart data={chartData}>
                <CartesianGrid strokeDasharray="3 3" vertical={false} stroke="#F3F4F6" />
                <XAxis dataKey="name" axisLine={false} tickLine={false} tick={{ fontSize: 12, fontWeight: 600, fill: '#6B7280' }} />
                <YAxis axisLine={false} tickLine={false} tick={{ fontSize: 12, fontWeight: 600, fill: '#6B7280' }} />
                <Tooltip contentStyle={{ borderRadius: '12px', border: '1px solid #E5E7EB', boxShadow: '0 1px 3px rgba(0,0,0,0.05)' }} />
                <Line type="monotone" dataKey="donations" stroke="#10B981" strokeWidth={3} dot={{ r: 4, fill: '#10B981', strokeWidth: 2, stroke: '#fff' }} activeDot={{ r: 6 }} />
              </LineChart>
            </ResponsiveContainer>
          </div>
        </div>

        <div className="bg-white p-6 rounded-xl border border-[#E5E7EB] shadow-sm overflow-hidden">
          <h3 className="text-xl font-bold text-[#111827] mb-6 pb-4 border-b border-[#F9FAFB]">Pending Verifications</h3>
          <div className="space-y-4">
            {users.filter(u => !u.is_verified && u.role !== 'admin').map((u) => (
              <div key={u.id} className="p-4 bg-[#F9FAFB] rounded-lg border border-[#E5E7EB]">
                <p className="font-bold text-[#111827]">{u.org_name}</p>
                <p className="text-[0.7rem] text-[#6B7280] font-bold uppercase tracking-wider mb-3">{u.role}</p>
                <div className="flex gap-2">
                  <button className="flex-1 py-2 bg-[#10B981] text-white text-[0.7rem] font-bold uppercase rounded-md shadow-sm">Verify</button>
                  <button className="flex-1 py-2 bg-white border border-[#E5E7EB] text-[#6B7280] text-[0.7rem] font-bold uppercase rounded-md">Ignore</button>
                </div>
              </div>
            ))}
            {users.filter(u => !u.is_verified && u.role !== 'admin').length === 0 && (
              <div className="py-12 text-center text-[#6B7280] flex flex-col items-center">
                <ShieldCheck className="w-10 h-10 mb-2 opacity-5" />
                <p className="text-sm font-medium">All users verified</p>
              </div>
            )}
          </div>
        </div>
      </div>
    </div>
  );
}

function AdminUsers() {
  const [users, setUsers] = useState<User[]>([]);
  const [tab, setTab] = useState<'all' | 'supermarket' | 'ngo'>('all');

  useEffect(() => {
    setUsers(storage.getUsers().filter(u => u.role !== 'admin'));
  }, []);

  const handleVerify = (id: number) => {
    const all = storage.getUsers();
    const updated = all.map(u => u.id === id ? { ...u, is_verified: true } : u);
    storage.saveUsers(updated);
    setUsers(updated.filter(u => u.role !== 'admin'));
    
    // Notify User
    storage.addNotification({
      user_id: id,
      message: `Your FoodBridge account has been verified by the administrator!`,
      type: 'success'
    });
  };

  const filtered = users.filter(u => tab === 'all' ? true : u.role === tab);

  return (
    <div className="space-y-6">
      <div className="flex justify-between items-center">
        <h2 className="text-2xl font-black text-slate-800">User Management</h2>
        <div className="flex bg-slate-100 p-1 rounded-xl">
          {(['all', 'supermarket', 'ngo'] as any[]).map((t) => (
            <button
              key={t}
              onClick={() => setTab(t)}
              className={`px-6 py-2 text-xs font-black uppercase tracking-widest rounded-lg transition-all ${
                tab === t ? 'bg-white text-[#10B981] shadow-sm' : 'text-slate-500'
              }`}
            >
              {t}
            </button>
          ))}
        </div>
      </div>

      <div className="bg-white rounded-3xl border border-slate-200 overflow-hidden shadow-sm">
        <div className="overflow-x-auto">
          <table className="w-full text-left">
            <thead>
              <tr className="bg-slate-50/50">
                <th className="px-8 py-4 text-[10px] font-black text-slate-400 uppercase tracking-widest">Organization</th>
                <th className="px-8 py-4 text-[10px] font-black text-slate-400 uppercase tracking-widest">Role</th>
                <th className="px-8 py-4 text-[10px] font-black text-slate-400 uppercase tracking-widest">Contact</th>
                <th className="px-8 py-4 text-[10px] font-black text-slate-400 uppercase tracking-widest">Status</th>
                <th className="px-8 py-4 text-[10px] font-black text-slate-400 uppercase tracking-widest text-right">Actions</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100">
              {filtered.map((u) => (
                <tr key={u.id} className="hover:bg-slate-50 transition-all">
                  <td className="px-8 py-6">
                    <p className="font-bold text-slate-800">{u.org_name}</p>
                    <p className="text-xs text-slate-400 font-medium">{u.email}</p>
                  </td>
                  <td className="px-8 py-6">
                    <Badge variant={u.role === 'supermarket' ? 'blue' : 'emerald'}>{u.role}</Badge>
                  </td>
                  <td className="px-8 py-6 text-sm text-slate-600 font-medium">{u.contact}</td>
                  <td className="px-8 py-6">
                    <Badge variant={u.is_verified ? 'emerald' : 'amber'}>
                      {u.is_verified ? 'Verified' : 'Pending'}
                    </Badge>
                  </td>
                  <td className="px-8 py-6 text-right space-x-2">
                    {!u.is_verified && (
                      <button 
                        onClick={() => handleVerify(u.id)}
                        className="px-4 py-2 bg-[#10B981] text-white text-[10px] font-black uppercase rounded-lg"
                      >
                        Verify
                      </button>
                    )}
                    <button className="px-4 py-2 border border-slate-200 text-red-500 text-[10px] font-black uppercase rounded-lg">Suspend</button>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </div>
    </div>
  );
}

function AdminDonations() { return <div className="p-8 text-center text-slate-400 font-bold border-2 border-dashed rounded-3xl">Comprehensive donations ledger view</div>; }
function AdminDelivery() { return <div className="p-8 text-center text-slate-400 font-bold border-2 border-dashed rounded-3xl">System-wide delivery logistics console</div>; }

function AdminAnalytics() {
  const data = [
    { month: 'Jan', donations: 45 },
    { month: 'Feb', donations: 52 },
    { month: 'Mar', donations: 89 },
    { month: 'Apr', donations: 120 },
    { month: 'May', donations: 145 },
    { month: 'Jun', donations: 190 },
  ];

  const categories = [
    { name: 'Bakery', value: 35 },
    { name: 'Dairy', value: 25 },
    { name: 'Produce', value: 20 },
    { name: 'Packaged', value: 15 },
    { name: 'Other', value: 5 },
  ];

  const COLORS = ['#10B981', '#F59E0B', '#3B82F6', '#8B5CF6', '#EC4899'];

  return (
    <div className="space-y-8">
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-8">
        <div className="bg-white p-8 rounded-[3rem] border border-slate-100 shadow-sm">
          <h4 className="text-xl font-black text-slate-800 mb-8">System Growth (Donations/Mo)</h4>
          <div className="h-[300px]">
            <ResponsiveContainer width="100%" height="100%">
              <BarChart data={data}>
                <CartesianGrid strokeDasharray="3 3" vertical={false} stroke="#F1F5F9" />
                <XAxis dataKey="month" axisLine={false} tickLine={false} tick={{ fontSize: 12, fontWeight: 700, fill: '#64748B' }} />
                <YAxis axisLine={false} tickLine={false} tick={{ fontSize: 12, fontWeight: 700, fill: '#64748B' }} />
                <Tooltip contentStyle={{ borderRadius: '1rem', border: 'none', boxShadow: '0 10px 25px -5px rgb(0 0 0 / 0.1)' }} />
                <Bar dataKey="donations" fill="#10B981" radius={[10, 10, 0, 0]} />
              </BarChart>
            </ResponsiveContainer>
          </div>
        </div>

        <div className="bg-white p-8 rounded-[3rem] border border-slate-100 shadow-sm">
          <h4 className="text-xl font-black text-slate-800 mb-8">Category Popularity</h4>
          <div className="h-[300px]">
            <ResponsiveContainer width="100%" height="100%">
              <PieChart>
                <Pie data={categories} dataKey="value" innerRadius={80} outerRadius={110} paddingAngle={5}>
                  {categories.map((entry, index) => <Cell key={index} fill={COLORS[index % COLORS.length]} />)}
                </Pie>
                <Tooltip />
              </PieChart>
            </ResponsiveContainer>
          </div>
          <div className="flex flex-wrap justify-center gap-4 mt-4">
            {categories.map((c, i) => (
              <div key={i} className="flex items-center gap-2">
                <div className="w-3 h-3 rounded-full" style={{ backgroundColor: COLORS[i] }} />
                <span className="text-[10px] font-black text-slate-500 uppercase tracking-widest">{c.name}</span>
              </div>
            ))}
          </div>
        </div>
      </div>
    </div>
  );
}

import { SupermarketSettings as AdminSettings } from './SupermarketHistory';
