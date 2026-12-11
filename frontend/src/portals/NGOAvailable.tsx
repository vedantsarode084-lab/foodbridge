import React, { useState, useEffect } from 'react';
import { 
  HandHeart, 
  Check, 
  X, 
  MapPin, 
  Clock, 
  Calendar,
  AlertCircle,
  ChevronRight
} from 'lucide-react';
import { User, Donation } from '../types';
import { storage } from '../utils/storage';
import Badge from '../components/ui/Badge';
import { motion, AnimatePresence } from 'motion/react';

export default function NGOAvailable({ user }: { user: User }) {
  const [offers, setOffers] = useState<Donation[]>([]);

  useEffect(() => {
    refreshOffers();
  }, [user.id]);

  const refreshOffers = () => {
    const all = storage.getDonations();
    setOffers(all.filter(d => d.ngo_id === user.id && d.status === 'pending'));
  };

  const handleAction = (id: number, action: 'confirm' | 'cancel') => {
    const all = storage.getDonations();
    const updated = all.map(d => 
      d.id === id ? { ...d, status: (action === 'confirm' ? 'confirmed' : 'cancelled') as any } : d
    );
    storage.saveDonations(updated);
    
    // Notify Supermarket
    const offer = all.find(d => d.id === id);
    if (offer) {
      storage.addNotification({
        user_id: offer.supermarket_id,
        message: `${user.org_name} has ${action === 'confirm' ? 'accepted' : 'declined'} your donation of ${offer.total_kg}kg`,
        type: action === 'confirm' ? 'success' : 'warning'
      });
    }

    refreshOffers();
  };

  return (
    <div className="space-y-8">
      <div>
        <h2 className="text-2xl font-black text-slate-800 tracking-tight">Available Donations</h2>
        <p className="text-slate-500 font-medium">Offers waiting for your confirmation</p>
      </div>

      <div className="grid grid-cols-1 md:grid-cols-2 xl:grid-cols-3 gap-6">
        {offers.map((offer, i) => {
          const donor = storage.getUsers().find(u => u.id === offer.supermarket_id);
          return (
            <motion.div 
              key={offer.id}
              initial={{ opacity: 0, y: 20 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ delay: i * 0.1 }}
              className="bg-white rounded-3xl shadow-sm border border-slate-200 overflow-hidden group hover:shadow-xl transition-all"
            >
              <div className="p-6 bg-emerald-50/50 border-b border-slate-50">
                <div className="flex justify-between items-start mb-4">
                  <div className="w-12 h-12 bg-white rounded-2xl flex items-center justify-center text-[#10B981] shadow-sm font-black text-xl">
                    {donor?.org_name.charAt(0)}
                  </div>
                  <Badge variant="emerald">New Offer</Badge>
                </div>
                <h3 className="text-xl font-black text-slate-800 tracking-tight mb-1">{donor?.org_name}</h3>
                <p className="text-xs text-slate-500 flex items-center gap-1 font-medium">
                  <MapPin className="w-3 h-3" /> {donor?.address}
                </p>
              </div>

              <div className="p-6 space-y-4">
                <div className="grid grid-cols-2 gap-4">
                  <div className="bg-slate-50 p-3 rounded-2xl border border-slate-100">
                    <p className="text-[10px] font-black text-slate-400 uppercase mb-1">Total Weight</p>
                    <p className="font-black text-slate-800">{offer.total_kg} kg</p>
                  </div>
                  <div className="bg-slate-50 p-3 rounded-2xl border border-slate-100">
                    <p className="text-[10px] font-black text-slate-400 uppercase mb-1">Pick Up ETA</p>
                    <p className="font-black text-slate-800">~2 Hours</p>
                  </div>
                </div>

                <div className="space-y-3">
                  <p className="text-[10px] font-black text-slate-400 uppercase tracking-widest">Included Items</p>
                  <div className="flex flex-wrap gap-2 text-xs text-slate-600 font-medium italic">
                    {offer.item_details || `${offer.items.length} items grouped by category`}
                  </div>
                </div>

                <div className="pt-6 border-t border-slate-50 grid grid-cols-2 gap-4">
                  <button 
                    onClick={() => handleAction(offer.id, 'cancel')}
                    className="py-3 px-4 bg-slate-100 hover:bg-slate-200 text-slate-600 font-bold rounded-xl transition-all flex items-center justify-center gap-2"
                  >
                    <X className="w-4 h-4" /> Decline
                  </button>
                  <button 
                    onClick={() => handleAction(offer.id, 'confirm')}
                    className="py-3 px-4 bg-[#10B981] hover:bg-emerald-600 text-white font-bold rounded-xl shadow-lg shadow-emerald-200 transition-all flex items-center justify-center gap-2"
                  >
                    <Check className="w-4 h-4" /> Accept
                  </button>
                </div>
              </div>
            </motion.div>
          );
        })}

        {offers.length === 0 && (
          <div className="col-span-full py-20 text-center bg-white rounded-3xl border-2 border-dashed border-slate-200 text-slate-400">
            <AlertCircle className="w-16 h-16 mx-auto mb-4 opacity-10" />
            <h3 className="text-xl font-bold">No active offers</h3>
            <p className="text-slate-400">Supermarkets will notify you when new donations available</p>
          </div>
        )}
      </div>
    </div>
  );
}
