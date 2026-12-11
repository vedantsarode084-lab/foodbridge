import React, { useState, useEffect } from 'react';
import { 
  Plus, 
  HandHeart, 
  ChevronRight, 
  ChevronLeft, 
  Check, 
  MapPin, 
  Clock, 
  Navigation,
  CheckCircle2,
  X,
  AlertTriangle
} from 'lucide-react';
import { User, InventoryItem, Donation, UserRole } from '../types';
import { storage } from '../utils/storage';
import { calculateDistance, getEstimateTime } from '../utils/geo';
import Badge from '../components/ui/Badge';
import { motion, AnimatePresence } from 'motion/react';

export default function SupermarketDonations({ user }: { user: User }) {
  const [donations, setDonations] = useState<Donation[]>([]);
  const [showScheduleModal, setShowScheduleModal] = useState(false);

  useEffect(() => {
    refreshDonations();
  }, []);

  const refreshDonations = () => {
    setDonations(storage.getDonations().filter(d => d.supermarket_id === user.id));
  };

  return (
    <div className="space-y-6">
      <div className="flex justify-between items-center">
        <div>
          <h2 className="text-2xl font-black text-slate-800 tracking-tight">Donations</h2>
          <p className="text-slate-500 font-medium">Manage and track your food donations</p>
        </div>
        <button 
          onClick={() => setShowScheduleModal(true)}
          className="px-6 py-3 bg-[#10B981] hover:bg-emerald-600 text-white font-bold rounded-xl shadow-lg transition-all flex items-center gap-2"
        >
          <Plus className="w-5 h-5" />
          Schedule Donation
        </button>
      </div>

      <div className="bg-white rounded-2xl shadow-sm border border-slate-200 overflow-hidden">
        <div className="overflow-x-auto">
          <table className="w-full text-left">
            <thead>
              <tr className="bg-slate-50 border-b border-slate-100">
                <th className="px-6 py-4 text-xs font-bold text-slate-500 uppercase tracking-wider">Scheduled Date</th>
                <th className="px-6 py-4 text-xs font-bold text-slate-500 uppercase tracking-wider">NGO Partner</th>
                <th className="px-6 py-4 text-xs font-bold text-slate-500 uppercase tracking-wider">Total Quantity</th>
                <th className="px-6 py-4 text-xs font-bold text-slate-500 uppercase tracking-wider">Status</th>
                <th className="px-6 py-4 text-xs font-bold text-slate-500 uppercase tracking-wider text-right">Actions</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100">
              {donations.map((d) => {
                const ngo = storage.getUsers().find(u => u.id === d.ngo_id);
                return (
                  <tr key={d.id} className="hover:bg-slate-50 transition-all text-sm group">
                    <td className="px-6 py-4">
                      <div className="font-bold text-slate-800">{d.scheduled_date}</div>
                      <div className="text-xs text-slate-400 font-medium">{d.pickup_time || 'Pending time'}</div>
                    </td>
                    <td className="px-6 py-4">
                      <div className="flex items-center gap-3">
                        <div className="w-8 h-8 bg-blue-50 text-blue-600 rounded-lg flex items-center justify-center font-bold text-xs">
                          {ngo?.org_name.charAt(0)}
                        </div>
                        <span className="font-bold text-slate-700">{ngo?.org_name}</span>
                      </div>
                    </td>
                    <td className="px-6 py-4 font-bold text-slate-700">{d.total_kg} kg</td>
                    <td className="px-6 py-4">
                      <Badge 
                        variant={
                          d.status === 'delivered' ? 'emerald' : 
                          d.status === 'confirmed' ? 'blue' : 
                          d.status === 'picked_up' || d.status === 'in_transit' ? 'amber' : 'slate'
                        }
                      >
                        {d.status.replace('_', ' ')}
                      </Badge>
                    </td>
                    <td className="px-6 py-4 text-right">
                      <button className="text-xs font-bold text-[#10B981] hover:underline">View Details</button>
                    </td>
                  </tr>
                );
              })}
              {donations.length === 0 && (
                <tr>
                  <td colSpan={5} className="px-6 py-12 text-center text-slate-400">
                    <HandHeart className="w-12 h-12 mx-auto mb-2 opacity-20" />
                    <p>No donations scheduled yet</p>
                  </td>
                </tr>
              )}
            </tbody>
          </table>
        </div>
      </div>

      <AnimatePresence>
        {showScheduleModal && (
          <ScheduleDonationModal 
            user={user}
            onClose={() => setShowScheduleModal(false)}
            onComplete={() => {
              setShowScheduleModal(false);
              refreshDonations();
            }}
          />
        )}
      </AnimatePresence>
    </div>
  );
}

function ScheduleDonationModal({ user, onClose, onComplete }: { user: User, onClose: () => void, onComplete: () => void }) {
  const [step, setStep] = useState(1);
  const [selectedItems, setSelectedItems] = useState<number[]>([]);
  const [selectedNGO, setSelectedNGO] = useState<User | null>(null);
  const [routeType, setRouteType] = useState<'fastest' | 'shortest' | 'avoid_traffic'>('fastest');
  
  const allDonations = storage.getDonations();
  const donatedItemIds = new Set(allDonations.filter(d => !['cancelled'].includes(d.status)).flatMap(d => d.items));

  const allInventory = storage.getInventory().filter(i => i.supermarket_id === user.id && !donatedItemIds.has(i.id));
  const inventory = [...allInventory].sort((a, b) => {
    const statusOrder = { 'critical': 0, 'near_expiry': 1, 'fresh': 2 };
    return statusOrder[a.status] - statusOrder[b.status];
  });
  
  const allUsers = storage.getUsers();
  const ngos = allUsers.filter(u => u.role === 'ngo' && u.is_verified)
    .map(ngo => ({
      ...ngo,
      distance: calculateDistance(user.latitude!, user.longitude!, ngo.latitude!, ngo.longitude!)
    }))
    .sort((a, b) => a.distance - b.distance);

  const totalKg = inventory.filter(i => selectedItems.includes(i.id)).reduce((acc, i) => acc + (Number(i.quantity) || 0), 0);

  const handleConfirm = () => {
    if (!selectedNGO) return;
    
    const selectedItemObjects = inventory.filter(i => selectedItems.includes(i.id));
    const itemDetails = selectedItemObjects.map(i => `${i.item_name} (${i.quantity}${i.unit})`).join(', ');

    const newDonation: Donation = {
      id: Date.now(),
      supermarket_id: user.id,
      ngo_id: selectedNGO.id,
      items: selectedItems,
      item_details: itemDetails,
      total_kg: totalKg,
      status: 'pending',
      scheduled_date: new Date().toISOString().split('T')[0],
      pickup_time: new Date(Date.now() + 2 * 60 * 60 * 1000).toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' }),
      route_type: routeType,
      distance_km: ngos.find(n => n.id === selectedNGO.id)?.distance,
      estimated_time: getEstimateTime(ngos.find(n => n.id === selectedNGO.id)?.distance || 0, routeType),
      created_at: new Date().toISOString()
    };

    const allDonations = storage.getDonations();
    storage.saveDonations([...allDonations, newDonation]);

    // Send notification to NGO
    storage.addNotification({
      user_id: selectedNGO.id,
      message: `New donation offer of ${totalKg}kg from ${user.org_name}`,
      type: 'success'
    });

    // Remove items from inventory
    const currentInventory = storage.getInventory();
    const updatedInventory = currentInventory.filter(i => !selectedItems.includes(i.id));
    storage.saveInventory(updatedInventory);

    onComplete();
  };

  return (
    <div className="fixed inset-0 z-[60] flex items-center justify-center p-4">
      <motion.div initial={{ opacity: 0 }} animate={{ opacity: 1 }} exit={{ opacity: 0 }} onClick={onClose} className="absolute inset-0 bg-slate-900/40 backdrop-blur-sm" />
      <motion.div 
        initial={{ opacity: 0, scale: 0.9, y: 30 }}
        animate={{ opacity: 1, scale: 1, y: 0 }}
        exit={{ opacity: 0, scale: 0.9, y: 30 }}
        className="relative bg-white w-full max-w-4xl rounded-3xl shadow-2xl overflow-hidden flex flex-col max-h-[90vh]"
      >
        {/* Header with Progress */}
        <div className="bg-[#10B981] p-8 text-white">
          <div className="flex justify-between items-center mb-6">
            <h3 className="text-2xl font-black tracking-tight">Schedule Donation</h3>
            <button onClick={onClose} className="p-2 hover:bg-white/10 rounded-xl transition-all">
              <X className="w-6 h-6" />
            </button>
          </div>
          <div className="flex items-center gap-4">
            {[1, 2].map((s) => (
              <div key={s} className="flex items-center gap-2">
                <div className={`w-8 h-8 rounded-full flex items-center justify-center font-bold text-sm transition-all ${
                  step === s ? 'bg-white text-[#10B981]' : 
                  step > s ? 'bg-emerald-400 text-emerald-900' : 'bg-emerald-600 text-emerald-200'
                }`}>
                  {step > s ? <Check className="w-4 h-4" /> : s}
                </div>
                <div className={`text-xs font-bold uppercase tracking-wider ${step >= s ? 'text-white' : 'text-emerald-400'}`}>
                  {s === 1 ? 'Items' : 'Partner'}
                </div>
                {s < 2 && <div className="w-8 h-0.5 bg-emerald-600" />}
              </div>
            ))}
          </div>
        </div>

        <div className="flex-1 overflow-y-auto p-8">
          {/* Step 1: Items */}
          {step === 1 && (
            <div className="space-y-6">
              <div className="flex justify-between items-center bg-emerald-50 p-4 rounded-xl border border-emerald-100">
                <p className="text-emerald-800 text-sm font-bold">Select critical and near-expiry items to include in this donation</p>
                <Badge variant="emerald">{selectedItems.length} selected</Badge>
              </div>
              <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                {inventory.map((item) => (
                  <label 
                    key={item.id} 
                    className={`p-5 rounded-2xl border-2 cursor-pointer transition-all flex items-center gap-4 ${
                      selectedItems.includes(item.id) 
                        ? 'border-[#10B981] bg-emerald-50/50 shadow-md' 
                        : 'border-slate-100 bg-white hover:border-emerald-200'
                    }`}
                  >
                    <input 
                      type="checkbox" 
                      className="hidden"
                      checked={selectedItems.includes(item.id)}
                      onChange={() => {
                        if (selectedItems.includes(item.id)) {
                          setSelectedItems(selectedItems.filter(id => id !== item.id));
                        } else {
                          setSelectedItems([...selectedItems, item.id]);
                        }
                      }}
                    />
                    <div className={`w-6 h-6 rounded-lg border-2 flex items-center justify-center transition-all ${
                      selectedItems.includes(item.id) ? 'bg-[#10B981] border-[#10B981]' : 'border-slate-300'
                    }`}>
                      {selectedItems.includes(item.id) && <Check className="w-4 h-4 text-white" />}
                    </div>
                    <div className="flex-1">
                      <p className="font-bold text-slate-800">{item.item_name}</p>
                      <p className="text-xs text-slate-500 font-medium">{item.category} • {item.quantity}{item.unit}</p>
                    </div>
                    <Badge variant={item.status === 'critical' ? 'red' : 'amber'}>{item.status.replace('_', ' ')}</Badge>
                  </label>
                ))}
                {inventory.length === 0 && (
                  <div className="col-span-full py-12 text-center text-slate-400 bg-slate-50 rounded-2xl border border-dashed border-slate-200">
                    <AlertTriangle className="w-12 h-12 mx-auto mb-2 opacity-20 text-amber-500" />
                    <p className="font-bold text-slate-600">No expiring items found</p>
                    <p className="text-sm">Add items to inventory to start donating</p>
                  </div>
                )}
              </div>
            </div>
          )}

          {/* Step 2: NGOs */}
          {step === 2 && (
            <div className="space-y-6">
              <div className="bg-blue-50 p-6 rounded-2xl border border-blue-100 flex items-center gap-4">
                <div className="w-12 h-12 bg-blue-100 text-blue-600 rounded-xl flex items-center justify-center">
                  <HandHeart className="w-6 h-6" />
                </div>
                <div>
                  <h4 className="font-bold text-blue-900">Choose a Partner NGO</h4>
                  <p className="text-blue-700 text-sm">Select verified organizations nearby to receive your donation payload ({totalKg}kg).</p>
                </div>
              </div>
              <div className="grid grid-cols-1 md:grid-cols-2 gap-4 max-h-[500px] overflow-y-auto pr-2 scrollbar-hide">
                {ngos.map((ngo) => (
                  <div 
                    key={ngo.id}
                    onClick={() => setSelectedNGO(ngo)}
                    className={`p-6 rounded-2xl border-2 cursor-pointer transition-all hover:shadow-md relative overflow-hidden group ${
                      selectedNGO?.id === ngo.id 
                        ? 'border-[#10B981] bg-emerald-50/50 shadow-sm' 
                        : 'border-slate-100 bg-white hover:border-emerald-200'
                    }`}
                  >
                    {selectedNGO?.id === ngo.id && (
                      <div className="absolute top-0 right-0 p-2 bg-[#10B981] text-white rounded-bl-xl">
                        <Check className="w-4 h-4" />
                      </div>
                    )}
                    <div className="flex justify-between items-start mb-3">
                      <div>
                        <h4 className="font-black text-slate-800 text-lg">{ngo.org_name}</h4>
                        <p className="text-xs text-slate-500 font-bold uppercase tracking-wider">{ngo.distance} KM AWAY</p>
                      </div>
                    </div>
                    <p className="text-sm text-slate-600 flex items-start gap-2 mb-4">
                      <MapPin className="w-4 h-4 mt-0.5 text-slate-400" /> 
                      <span className="flex-1">{ngo.address}</span>
                    </p>
                    <div className="flex items-center gap-4 pt-4 border-t border-slate-100">
                      <div className="flex flex-col">
                        <span className="text-[10px] text-slate-400 font-bold uppercase tracking-wider">Estimated Distance</span>
                        <span className="font-bold text-slate-700 text-sm flex items-center gap-1">
                          <Navigation className="w-3.5 h-3.5 text-[#10B981]" /> {ngo.distance} km
                        </span>
                      </div>
                      <div className="flex flex-col">
                        <span className="text-[10px] text-slate-400 font-bold uppercase tracking-wider">Impact</span>
                        <span className="font-bold text-slate-700 text-sm flex items-center gap-1">
                          <HandHeart className="w-3 h-3 text-[#10B981]" /> {ngo.meals_served || 0}+ served
                        </span>
                      </div>
                    </div>
                  </div>
                ))}
              </div>
            </div>
          )}
        </div>

        {/* Footer */}
        <div className="p-8 bg-slate-50 border-t border-slate-100 flex justify-between items-center">
          <button 
            onClick={() => step > 1 ? setStep(step - 1) : onClose()}
            className="px-6 py-3 text-slate-600 font-bold flex items-center gap-2 hover:bg-slate-200 rounded-xl transition-all"
          >
            <ChevronLeft className="w-5 h-5" />
            {step === 1 ? 'Cancel' : 'Back'}
          </button>
          
          <div className="flex gap-4">
            {step < 2 ? (
              <button 
                disabled={(step === 1 && selectedItems.length === 0)}
                onClick={() => setStep(step + 1)}
                className="px-8 py-3 bg-[#10B981] hover:bg-emerald-600 disabled:opacity-50 disabled:cursor-not-allowed text-white font-bold rounded-xl shadow-lg transition-all flex items-center gap-2"
              >
                Next Step
                <ChevronRight className="w-5 h-5" />
              </button>
            ) : (
              <button 
                disabled={!selectedNGO}
                onClick={handleConfirm}
                className="px-10 py-3 bg-[#10B981] hover:bg-emerald-600 disabled:opacity-50 disabled:cursor-not-allowed text-white font-bold rounded-xl shadow-lg transition-all flex items-center gap-2"
              >
                <CheckCircle2 className="w-5 h-5" />
                Confirm Donation
              </button>
            )}
          </div>
        </div>
      </motion.div>
    </div>
  );
}
