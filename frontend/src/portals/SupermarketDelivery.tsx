import React, { useState, useEffect } from 'react';
import { 
  Truck, 
  MapPin, 
  Clock, 
  CheckCircle2, 
  Navigation,
  ExternalLink,
  ChevronRight,
  Package,
  User as UserIcon,
  Phone
} from 'lucide-react';
import { User, Donation, Delivery, DonationStatus } from '../types';
import { storage } from '../utils/storage';
import Badge from '../components/ui/Badge';
import { motion, AnimatePresence } from 'motion/react';
import AppMap from '../components/Map';

export default function SupermarketDelivery({ user }: { user: User }) {
  const [donations, setDonations] = useState<Donation[]>([]);
  const [selectedDonation, setSelectedDonation] = useState<Donation | null>(null);

  useEffect(() => {
    refreshData();
  }, []);

  const refreshData = () => {
    const all = storage.getDonations().filter(d => 
      d.supermarket_id === user.id && 
      ['confirmed', 'awaiting_pickup', 'picked_up', 'in_transit', 'delayed'].includes(d.status)
    );
    setDonations(all);
    if (all.length > 0 && !selectedDonation) {
      setSelectedDonation(all[0]);
    }
  };

  const updateStatus = (newStatus: DonationStatus) => {
    if (!selectedDonation) return;
    const all = storage.getDonations();
    const updated = all.map(d => d.id === selectedDonation.id ? { ...d, status: newStatus } : d);
    storage.saveDonations(updated);
    
    // Notify NGO
    storage.addNotification({
      user_id: selectedDonation.ngo_id,
      message: `Delivery update from ${user.org_name}: Status is now ${newStatus.replace('_', ' ')}`,
      type: 'info'
    });

    refreshData();
    setSelectedDonation({ ...selectedDonation, status: newStatus });
  };

  const ngo = selectedDonation ? storage.getUsers().find(u => u.id === selectedDonation.ngo_id) : null;

  return (
    <div className="grid grid-cols-1 lg:grid-cols-3 gap-8">
      {/* Active Deliveries List */}
      <div className="lg:col-span-1 space-y-6">
        <h3 className="text-xl font-bold text-slate-800">Active Deliveries</h3>
        <div className="space-y-4">
          {donations.map((d) => {
            const ngoPartner = storage.getUsers().find(u => u.id === d.ngo_id);
            return (
              <button
                key={d.id}
                onClick={() => setSelectedDonation(d)}
                className={`w-full p-4 rounded-xl border-2 text-left transition-all ${
                  selectedDonation?.id === d.id ? 'border-[#10B981] bg-[#10B9811A] shadow-sm' : 'border-[#E5E7EB] bg-white hover:border-[#10B981]'
                }`}
              >
                <div className="flex justify-between items-start mb-3">
                  <Badge variant={
                    d.status === 'confirmed' ? 'blue' : 
                    d.status === 'delayed' ? 'red' : 
                    d.status === 'awaiting_pickup' ? 'amber' :
                    d.status === 'picked_up' ? 'emerald' : 'amber'
                  }>
                    {d.status.replace('_', ' ')}
                  </Badge>
                  <span className="text-[0.75rem] font-semibold text-[#6B7280]">ID: #{d.id.toString().slice(-4)}</span>
                </div>
                <h4 className="font-bold text-[#111827] mb-1">{ngoPartner?.org_name}</h4>
                <p className="text-xs text-[#6B7280] font-medium mb-3">{d.total_kg}kg • {d.items.length} items</p>
                <div className="flex items-center justify-between text-[0.75rem] font-bold uppercase tracking-wider text-[#6B7280]">
                  <span>ETA: ~45m</span>
                  {selectedDonation?.id === d.id && <ChevronRight className="w-4 h-4 text-[#10B981]" />}
                </div>
              </button>
            );
          })}
          {donations.length === 0 && (
            <div className="p-10 text-center text-[#6B7280] bg-white rounded-xl border-2 border-dashed border-[#E5E7EB]">
              <Truck className="w-10 h-10 mx-auto mb-2 opacity-10" />
              <p className="font-semibold">No active deliveries</p>
            </div>
          )}
        </div>

        {/* Past Deliveries Mini Panel */}
        <div className="pt-6 border-t border-[#E5E7EB]">
          <h4 className="text-[0.7rem] font-bold text-[#6B7280] uppercase tracking-wider mb-4">Past Deliveries</h4>
          <div className="space-y-2">
            {[1, 2].map(i => (
              <div key={i} className="flex items-center justify-between p-3 bg-white rounded-lg border border-[#E5E7EB] opacity-60">
                <div className="flex items-center gap-3">
                  <Package className="w-4 h-4 text-[#6B7280]" />
                  <span className="text-xs font-semibold text-[#111827]">NGO Foundation</span>
                </div>
                <Badge variant="emerald">Delivered</Badge>
              </div>
            ))}
          </div>
        </div>
      </div>

      {/* Logistics View */}
      <div className="lg:col-span-2 space-y-6">
        {selectedDonation ? (
          <motion.div 
            key={selectedDonation.id}
            initial={{ opacity: 0, x: 20 }}
            animate={{ opacity: 1, x: 0 }}
            className="space-y-6"
          >
            {/* Status Stepper */}
            <div className="bg-white p-6 rounded-xl shadow-sm border border-[#E5E7EB]">
              <div className="flex justify-between mb-8 relative">
                {/* Connector Line */}
                <div className="absolute top-5 left-0 w-full h-1 bg-[#F3F4F6] -z-0" />
                <div className={`absolute top-5 left-0 h-1 bg-[#10B981] transition-all duration-1000 -z-0`} style={{ 
                  width: selectedDonation.status === 'confirmed' ? '0%' : 
                         selectedDonation.status === 'picked_up' ? '33%' :
                         selectedDonation.status === 'in_transit' ? '66%' : '100%'
                }} />

                {[
                  { id: 'confirmed', label: 'Scheduled', icon: Clock },
                  { id: 'picked_up', label: 'Picked Up', icon: Package },
                  { id: 'in_transit', label: 'In Transit', icon: Truck },
                  { id: 'delivered', label: 'Delivered', icon: CheckCircle2 },
                ].map((step, idx) => {
                  const statuses = ['confirmed', 'picked_up', 'in_transit', 'delivered'];
                  const isCompleted = statuses.indexOf(selectedDonation.status) >= idx;
                  const isCurrent = selectedDonation.status === step.id;

                  return (
                    <div key={idx} className="relative z-10 flex flex-col items-center gap-3">
                      <div className={`w-10 h-10 rounded-full flex items-center justify-center transition-all ${
                        isCompleted ? 'bg-[#10B981] text-white shadow-sm' : 'bg-white border border-[#E5E7EB] text-[#6B7280]'
                      }`}>
                        {React.createElement(step.icon, { className: 'w-5 h-5' })}
                      </div>
                      <span className={`text-[0.7rem] font-bold uppercase tracking-wider ${isCompleted ? 'text-[#111827]' : 'text-[#6B7280]'}`}>
                        {step.label}
                      </span>
                    </div>
                  );
                })}
              </div>

              <div className="flex flex-col sm:flex-row justify-between items-center gap-6 pt-6 border-t border-[#F9FAFB]">
                <div className="flex items-center gap-6">
                  <div className="bg-[#F9FAFB] p-4 rounded-lg border border-[#E5E7EB]">
                    <p className="text-[0.75rem] font-bold text-[#6B7280] uppercase mb-1">Route Info</p>
                    <p className="text-xl font-bold text-[#111827] tracking-tight">Direct Path</p>
                  </div>
                </div>

                <div className="flex gap-3">
                  {selectedDonation.status === 'confirmed' && (
                    <button 
                      onClick={() => updateStatus('awaiting_pickup')}
                      className="px-5 py-2.5 bg-amber-500 hover:bg-amber-600 text-white font-semibold rounded-lg shadow-sm transition-all text-sm"
                    >
                      Awaiting Pickup
                    </button>
                  )}
                  {selectedDonation.status === 'awaiting_pickup' && (
                    <button 
                      onClick={() => updateStatus('picked_up')}
                      className="px-5 py-2.5 bg-[#10B981] hover:bg-emerald-600 text-white font-semibold rounded-lg shadow-sm transition-all text-sm"
                    >
                      Confirm Pickup
                    </button>
                  )}
                  {selectedDonation.status === 'picked_up' && (
                    <button 
                      onClick={() => updateStatus('in_transit')}
                      className="px-5 py-2.5 bg-[#3B82F6] hover:bg-blue-600 text-white font-semibold rounded-lg shadow-sm transition-all text-sm flex items-center gap-2"
                    >
                      <Navigation className="w-4 h-4" />
                      Start Transit
                    </button>
                  )}
                  {(selectedDonation.status === 'in_transit' || selectedDonation.status === 'picked_up') && (
                    <button 
                      onClick={() => updateStatus('delayed')}
                      className="px-5 py-2.5 bg-red-500 hover:bg-red-600 text-white font-semibold rounded-lg shadow-sm transition-all text-sm"
                    >
                      Mark Delayed
                    </button>
                  )}
                  {selectedDonation.status === 'delayed' && (
                    <button 
                      onClick={() => updateStatus('in_transit')}
                      className="px-5 py-2.5 bg-[#3B82F6] hover:bg-blue-600 text-white font-semibold rounded-lg shadow-sm transition-all text-sm"
                    >
                      Back on Track
                    </button>
                  )}
                  {selectedDonation.status === 'in_transit' && (
                    <div className="flex gap-2">
                       <button 
                        onClick={() => updateStatus('delivered')}
                        className="px-5 py-2.5 bg-[#10B981] hover:bg-emerald-600 text-white font-semibold rounded-lg shadow-sm transition-all text-sm"
                      >
                        Full Delivery
                      </button>
                      <button 
                        onClick={() => updateStatus('partial_delivery')}
                        className="px-5 py-2.5 bg-amber-600 hover:bg-amber-700 text-white font-semibold rounded-lg shadow-sm transition-all text-sm"
                      >
                        Partial Delivery
                      </button>
                    </div>
                  )}
                  <button className="p-2.5 bg-[#F3F4F6] hover:bg-[#E5E7EB] text-[#6B7280] rounded-lg transition-all border border-[#E5E7EB]">
                    <Phone className="w-5 h-5" />
                  </button>
                </div>
              </div>
            </div>

            {/* Map Container */}
            <div className="h-[400px] bg-white rounded-xl shadow-sm overflow-hidden border border-[#E5E7EB] relative group">
              <AppMap 
                origin={[user.latitude!, user.longitude!]} 
                destination={[ngo?.latitude!, ngo?.longitude!]}
                destLabel={ngo?.org_name}
              />
            </div>
          </motion.div>
        ) : (
          <div className="h-full flex items-center justify-center p-12 bg-white rounded-3xl border-2 border-dashed border-slate-100 text-slate-400">
            <div className="text-center">
              <Navigation className="w-16 h-16 mx-auto mb-4 opacity-5" />
              <p className="text-lg font-bold">Select a donation to see logistics</p>
              <p className="text-sm">Status updates and routing will appear here</p>
            </div>
          </div>
        )}
      </div>
    </div>
  );
}
