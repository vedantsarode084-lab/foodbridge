import React, { useState, useEffect } from 'react';
import { History, Search, Download, Calendar } from 'lucide-react';
import { User, Donation } from '../types';
import { storage } from '../utils/storage';
import Badge from '../components/ui/Badge';

export default function SupermarketHistory({ user }: { user: User }) {
  const [history, setHistory] = useState<Donation[]>([]);
  const [searchTerm, setSearchTerm] = useState('');

  useEffect(() => {
    const all = storage.getDonations().filter(d => 
      d.supermarket_id === user.id && ['delivered', 'partial_delivery'].includes(d.status)
    );
    setHistory(all.sort((a, b) => new Date(b.created_at).getTime() - new Date(a.created_at).getTime()));
  }, [user.id]);

  return (
    <div className="space-y-6">
      <div className="flex flex-col sm:flex-row justify-between items-start sm:items-center gap-4">
        <div>
          <h2 className="text-2xl font-black text-slate-800 tracking-tight">Donation History</h2>
          <p className="text-slate-500 font-medium tracking-tight">Review your completed contributions</p>
        </div>
        <button className="flex items-center gap-2 px-6 py-3 bg-white border border-slate-200 rounded-xl font-bold text-slate-700 hover:bg-slate-50 transition-all shadow-sm">
          <Download className="w-5 h-5" />
          Export Report
        </button>
      </div>

      <div className="bg-white rounded-xl shadow-sm border border-[#E5E7EB] overflow-hidden">
        <div className="p-5 border-b border-[#E5E7EB] bg-[#F9FAFB] flex flex-col sm:flex-row gap-4">
          <div className="relative flex-1">
            <Search className="absolute left-4 top-1/2 -translate-y-1/2 w-4 h-4 text-[#6B7280]" />
            <input 
              type="text" 
              placeholder="Filter by NGO name..." 
              value={searchTerm}
              onChange={(e) => setSearchTerm(e.target.value)}
              className="w-full pl-11 pr-4 py-2.5 bg-white border border-[#E5E7EB] rounded-lg focus:ring-2 focus:ring-[#10B981] outline-none text-sm transition-all"
            />
          </div>
          <div className="flex gap-2">
            <button className="px-4 py-2 bg-white border border-[#E5E7EB] rounded-lg text-[0.75rem] font-bold text-[#6B7280] flex items-center gap-2 hover:bg-slate-50">
              <Calendar className="w-4 h-4" />
              Last 30 Days
            </button>
          </div>
        </div>

        <div className="overflow-x-auto">
          <table className="w-full text-left">
            <thead>
              <tr className="bg-[#F9FAFB]">
                <th className="px-6 py-3.5 text-[0.75rem] font-bold text-[#6B7280] uppercase tracking-wider">Completion Date</th>
                <th className="px-6 py-3.5 text-[0.75rem] font-bold text-[#6B7280] uppercase tracking-wider">Partner NGO</th>
                <th className="px-6 py-3.5 text-[0.75rem] font-bold text-[#6B7280] uppercase tracking-wider">Impact</th>
                <th className="px-6 py-3.5 text-[0.75rem] font-bold text-[#6B7280] uppercase tracking-wider">Items Count</th>
                <th className="px-6 py-3.5 text-[0.75rem] font-bold text-[#6B7280] uppercase tracking-wider">Status</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-[#E5E7EB]">
              {history.map((d) => {
                const ngo = storage.getUsers().find(u => u.id === d.ngo_id);
                return (
                  <tr key={d.id} className="hover:bg-slate-50 transition-all font-medium text-[0.875rem]">
                    <td className="px-6 py-5 text-[#111827]">{d.scheduled_date}</td>
                    <td className="px-6 py-5">
                      <div className="flex items-center gap-3">
                        <div className="w-8 h-8 rounded-lg bg-[#10B9811A] flex items-center justify-center text-[#10B981] font-bold text-[10px]">
                          {ngo?.org_name.charAt(0)}
                        </div>
                        <span className="text-[#111827]">{ngo?.org_name}</span>
                      </div>
                    </td>
                    <td className="px-6 py-5 font-bold text-[#059669]">{d.total_kg} kg</td>
                    <td className="px-6 py-5 text-[#6B7280]">{d.items.length} items</td>
                    <td className="px-6 py-5">
                      <Badge variant={d.status === 'delivered' ? 'emerald' : 'amber'}>
                        {d.status === 'delivered' ? 'Completed' : 'Partial'}
                      </Badge>
                    </td>
                  </tr>
                );
              })}
              {history.length === 0 && (
                <tr>
                  <td colSpan={5} className="px-8 py-16 text-center text-slate-400">
                    <History className="w-16 h-16 mx-auto mb-4 opacity-5" />
                    <p className="font-bold text-lg">Your history is currently empty</p>
                    <p className="text-sm">Completed donations will appear here automatically</p>
                  </td>
                </tr>
              )}
            </tbody>
          </table>
        </div>
      </div>
    </div>
  );
}

export function SupermarketSettings({ user }: { user: User }) {
  const [userData, setUserData] = useState(user);

  const handleSave = () => {
    const all = storage.getUsers();
    const updated = all.map(u => u.id === user.id ? userData : u);
    storage.saveUsers(updated);
    storage.setCurrentUser(userData);
    alert('Settings saved successfully!');
  };

  return (
    <div className="max-w-4xl space-y-8">
      <div>
        <h2 className="text-2xl font-black text-slate-800 tracking-tight">Account Settings</h2>
        <p className="text-slate-500 font-medium">Manage your organization profile and preferences</p>
      </div>

      <div className="bg-white rounded-xl shadow-sm border border-[#E5E7EB] p-6 lg:p-10 space-y-10">
        <section className="space-y-6">
          <h3 className="text-[0.75rem] font-bold text-[#6B7280] uppercase tracking-wider flex items-center gap-4">
            Organization Identity
            <div className="flex-1 h-px bg-[#F3F4F6]" />
          </h3>
          <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
            <div className="space-y-2">
              <label className="text-sm font-semibold text-[#374151]">Display Name</label>
              <input 
                value={userData.org_name}
                onChange={e => setUserData({ ...userData, org_name: e.target.value })}
                className="w-full px-4 py-2.5 bg-[#F9FAFB] border border-[#E5E7EB] rounded-lg focus:ring-2 focus:ring-[#10B981] outline-none transition-all text-sm"
              />
            </div>
            <div className="space-y-2">
              <label className="text-sm font-semibold text-[#374151]">Email Address</label>
              <input 
                disabled
                value={userData.email}
                className="w-full px-4 py-2.5 bg-[#F3F4F6] border border-[#E5E7EB] rounded-lg text-[#6B7280] cursor-not-allowed text-sm"
              />
            </div>
          </div>
        </section>

        <section className="space-y-6">
          <h3 className="text-[0.75rem] font-bold text-[#6B7280] uppercase tracking-wider flex items-center gap-4">
            Contact & Location
            <div className="flex-1 h-px bg-[#F3F4F6]" />
          </h3>
          <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
            <div className="space-y-2">
              <label className="text-sm font-semibold text-[#374151]">Phone Number</label>
              <input 
                value={userData.contact}
                onChange={e => setUserData({ ...userData, contact: e.target.value })}
                className="w-full px-4 py-2.5 bg-[#F9FAFB] border border-[#E5E7EB] rounded-lg focus:ring-2 focus:ring-[#10B981] outline-none text-sm"
              />
            </div>
            <div className="space-y-2">
              <label className="text-sm font-semibold text-[#374151]">Physical Address</label>
              <input 
                value={userData.address}
                onChange={e => setUserData({ ...userData, address: e.target.value })}
                className="w-full px-4 py-2.5 bg-[#F9FAFB] border border-[#E5E7EB] rounded-lg focus:ring-2 focus:ring-[#10B981] outline-none text-sm"
              />
            </div>
          </div>
        </section>

        <div className="pt-8 border-t border-[#F3F4F6] flex justify-end">
          <button 
            onClick={handleSave}
            className="px-8 py-3 bg-[#10B981] hover:bg-emerald-600 text-white font-bold rounded-lg shadow-sm transition-all"
          >
            Save Changes
          </button>
        </div>
      </div>
    </div>
  );
}
