
import React, { useState, useEffect } from 'react';
import {
  Plus,
  Trash2,
  Search,
  ChevronLeft,
  ChevronRight,
  Package,
  Filter,
  X
} from 'lucide-react';
import { User, InventoryItem, ItemStatus } from '../types';
import { storage } from '../utils/storage';
import { predictFoodRisk } from '../services/mlApi';
import Badge from '../components/ui/Badge';
import { motion, AnimatePresence } from 'motion/react';

export default function SupermarketInventory({ user }: { user: User }) {
  const [items, setItems] = useState<InventoryItem[]>([]);
  const [searchTerm, setSearchTerm] = useState('');
  const [showAddModal, setShowAddModal] = useState(false);
  const [currentPage, setCurrentPage] = useState(1);
  const itemsPerPage = 10;

  useEffect(() => {
    refreshInventory();
  }, []);

  const refreshInventory = () => {
    setItems(
      storage
        .getInventory()
        .filter(i => i.supermarket_id === user.id)
    );
  };

  const handleDelete = (id: number) => {
    const updated = storage
      .getInventory()
      .filter(i => i.id !== id);

    storage.saveInventory(updated);
    refreshInventory();
  };

  const filteredItems = items.filter(i =>
    i.item_name.toLowerCase().includes(searchTerm.toLowerCase()) ||
    i.category.toLowerCase().includes(searchTerm.toLowerCase())
  );

  const totalPages = Math.ceil(filteredItems.length / itemsPerPage);

  const paginatedItems = filteredItems.slice(
    (currentPage - 1) * itemsPerPage,
    currentPage * itemsPerPage
  );

  return (
    <div className="space-y-6">

      {/* Header */}
      <div className="flex flex-col sm:flex-row justify-between items-start sm:items-center gap-4">

        <div className="flex items-center gap-4 w-full sm:w-auto">

          <div className="relative flex-1 sm:w-80">

            <Search className="absolute left-4 top-1/2 -translate-y-1/2 w-4 h-4 text-slate-400" />

            <input
              type="text"
              placeholder="Search items..."
              value={searchTerm}
              onChange={(e) => setSearchTerm(e.target.value)}
              className="w-full pl-11 pr-4 py-3 bg-white border border-slate-200 rounded-xl focus:ring-2 focus:ring-[#10B981] outline-none transition-all shadow-sm"
            />

          </div>

          <button
            className="p-3 bg-white border border-slate-200 rounded-xl text-slate-500 hover:text-[#10B981] transition-all"
          >
            <Filter className="w-5 h-5" />
          </button>

        </div>

        <button
          onClick={() => setShowAddModal(true)}
          className="w-full sm:w-auto px-6 py-3 bg-[#10B981] hover:bg-emerald-600 text-white font-bold rounded-xl shadow-lg shadow-emerald-200 transition-all flex items-center justify-center gap-2"
        >
          <Plus className="w-5 h-5" />
          Add New Item
        </button>

      </div>

      {/* Inventory Table */}
      <div className="bg-white rounded-2xl shadow-sm border border-slate-200 overflow-hidden">

        <div className="overflow-x-auto">

          <table className="w-full text-left">

            <thead>
              <tr className="bg-slate-50 border-b border-slate-100">

                <th className="px-6 py-4 text-xs font-bold text-slate-500 uppercase tracking-wider">
                  Item Name
                </th>

                <th className="px-6 py-4 text-xs font-bold text-slate-500 uppercase tracking-wider">
                  Category
                </th>

                <th className="px-6 py-4 text-xs font-bold text-slate-500 uppercase tracking-wider">
                  Quantity
                </th>

                <th className="px-6 py-4 text-xs font-bold text-slate-500 uppercase tracking-wider">
                  Expiry Date
                </th>

                <th className="px-6 py-4 text-xs font-bold text-slate-500 uppercase tracking-wider">
                  Status
                </th>

                <th className="px-6 py-4 text-xs font-bold text-slate-500 uppercase tracking-wider text-right">
                  Actions
                </th>

              </tr>
            </thead>

            <tbody className="divide-y divide-slate-100">

              {paginatedItems.map((item) => (

                <tr
                  key={item.id}
                  className="hover:bg-slate-50/50 transition-all text-sm group"
                >

                  <td className="px-6 py-4">

                    <div className="flex items-center gap-3">

                      <div className="w-10 h-10 bg-emerald-50 text-[#10B981] rounded-lg flex items-center justify-center font-bold">
                        {item.item_name.charAt(0)}
                      </div>

                      <span className="font-bold text-slate-800">
                        {item.item_name}
                      </span>

                    </div>

                  </td>

                  <td className="px-6 py-4">

                    <span className="text-slate-500 font-medium bg-slate-100/50 px-2 py-1 rounded-md">
                      {item.category}
                    </span>

                  </td>

                  <td className="px-6 py-4 font-bold text-slate-700">

                    {item.quantity}{' '}

                    <span className="text-slate-400 font-medium">
                      {item.unit}
                    </span>

                  </td>

                  <td className="px-6 py-4 text-slate-600 font-medium">
                    {item.expiry_date}
                  </td>

                  <td className="px-6 py-4">

                    <Badge
                      variant={
                        item.status === 'critical'
                          ? 'red'
                          : item.status === 'near_expiry'
                            ? 'amber'
                            : 'emerald'
                      }
                    >
                      {item.status.replace('_', ' ')}
                    </Badge>

                  </td>

                  <td className="px-6 py-4 text-right">

                    <button
                      onClick={() => handleDelete(item.id)}
                      className="p-2 text-slate-300 hover:text-red-500 hover:bg-red-50 rounded-lg transition-all"
                    >
                      <Trash2 className="w-5 h-5" />
                    </button>

                  </td>

                </tr>

              ))}

              {paginatedItems.length === 0 && (

                <tr>

                  <td
                    colSpan={6}
                    className="px-6 py-12 text-center text-slate-400"
                  >

                    <Package className="w-12 h-12 mx-auto mb-2 opacity-20" />

                    <p>No items found in your inventory</p>

                  </td>

                </tr>

              )}

            </tbody>

          </table>

        </div>

        {/* Pagination */}
        {totalPages > 1 && (

          <div className="px-6 py-4 bg-slate-50/50 border-t border-slate-100 flex items-center justify-between">

            <span className="text-xs font-bold text-slate-500">

              Showing{' '}
              {(currentPage - 1) * itemsPerPage + 1}
              {' '}to{' '}
              {Math.min(
                currentPage * itemsPerPage,
                filteredItems.length
              )}
              {' '}of{' '}
              {filteredItems.length}

            </span>

            <div className="flex items-center gap-2">

              <button
                disabled={currentPage === 1}
                onClick={() => setCurrentPage(p => p - 1)}
                className="p-2 border border-slate-200 rounded-lg disabled:opacity-50 hover:bg-white transition-all shadow-sm"
              >
                <ChevronLeft className="w-4 h-4" />
              </button>

              <span className="text-xs font-bold text-slate-700 mx-2">
                {currentPage} / {totalPages}
              </span>

              <button
                disabled={currentPage === totalPages}
                onClick={() => setCurrentPage(p => p + 1)}
                className="p-2 border border-slate-200 rounded-lg disabled:opacity-50 hover:bg-white transition-all shadow-sm"
              >
                <ChevronRight className="w-4 h-4" />
              </button>

            </div>

          </div>

        )}

      </div>

      {/* Add Item Modal */}
      <AnimatePresence>

        {showAddModal && (

          <AddItemModal
            onClose={() => setShowAddModal(false)}
            onAdd={(newItem) => {

              const all = storage.getInventory();

              storage.saveInventory([
                ...all,
                {
                  ...newItem,
                  id: Date.now(),
                  supermarket_id: user.id
                }
              ]);

              refreshInventory();

            }}
          />

        )}

      </AnimatePresence>

    </div>
  );
}


/* ============================================================
   ADD ITEM MODAL
   ============================================================ */

function AddItemModal({
  onClose,
  onAdd
}: {
  onClose: () => void;
  onAdd: (item: any) => void;
}) {

  const [formData, setFormData] = useState({
    item_name: '',
    category: 'Bakery',
    quantity: 1,
    unit: 'kg',
    received_date: '',
    expiry_date: '',
    daily_sale_rate: 10
  });

  const [isPredicting, setIsPredicting] = useState(false);

  const categories = [
    'Bakery',
    'Dairy',
    'Produce',
    'Packaged',
    'Beverages',
    'Other'
  ];

  const units = [
    'kg',
    'liters',
    'packets',
    'loaves',
    'units'
  ];


  /* ============================================================
     ML PREDICTION + SAVE
     ============================================================ */

  const handleSubmit = async (e: React.FormEvent) => {

    e.preventDefault();

    try {

      setIsPredicting(true);

      const receivedDate = new Date(formData.received_date);
      const expiryDate = new Date(formData.expiry_date);
      const today = new Date();

      /*
       * Calculate shelf life
       */
      const shelfLifeDays = Math.max(
        1,
        Math.ceil(
          (expiryDate.getTime() - receivedDate.getTime()) /
          (1000 * 60 * 60 * 24)
        )
      );

      /*
       * Calculate how many days the item
       * has already been in inventory.
       */
      const daysSinceReceived = Math.max(
        0,
        Math.floor(
          (today.getTime() - receivedDate.getTime()) /
          (1000 * 60 * 60 * 24)
        )
      );

      /*
       * Call FoodBridge Flask ML API
       */
      const result = await predictFoodRisk({

        item_name: formData.item_name,

        category: formData.category,

        quantity: Number(formData.quantity),

        shelf_life_days: shelfLifeDays,

        days_since_received: daysSinceReceived,

        daily_sale_rate: Number(formData.daily_sale_rate),

        day_of_week: today.getDay(),

        month: today.getMonth() + 1

      });

      console.log(
        'FoodBridge ML Prediction:',
        result
      );


      /*
       * Convert ML model result into
       * FoodBridge status.
       *
       * Low    -> Fresh
       * Medium -> Near Expiry
       * High   -> Critical
       */
      let status: ItemStatus;

      if (result.risk_label === 'High') {

        status = 'critical';

      } else if (result.risk_label === 'Medium') {

        status = 'near_expiry';

      } else {

        status = 'fresh';

      }


      /*
       * Save the item into FoodBridge inventory.
       */
      onAdd({

        ...formData,

        status

      });


      /*
       * Close modal after successful
       * prediction and save.
       */
      onClose();

    } catch (error) {

      console.error(
        'FoodBridge ML prediction error:',
        error
      );

      alert(
        'Unable to connect to the FoodBridge ML server.\n\n' +
        'Please make sure your Flask API is running on:\n' +
        'http://127.0.0.1:5000'
      );

    } finally {

      setIsPredicting(false);

    }

  };


  return (

    <div className="fixed inset-0 z-[60] flex items-center justify-center p-4">

      {/* Background */}
      <motion.div
        initial={{ opacity: 0 }}
        animate={{ opacity: 1 }}
        exit={{ opacity: 0 }}
        onClick={onClose}
        className="absolute inset-0 bg-slate-900/40 backdrop-blur-sm"
      />


      {/* Modal */}
      <motion.div
        initial={{
          opacity: 0,
          scale: 0.9,
          y: 20
        }}
        animate={{
          opacity: 1,
          scale: 1,
          y: 0
        }}
        exit={{
          opacity: 0,
          scale: 0.9,
          y: 20
        }}
        className="relative bg-white w-full max-w-lg rounded-3xl shadow-2xl overflow-hidden"
      >

        {/* Header */}
        <div className="bg-[#10B981] p-6 text-white flex justify-between items-center">

          <div>

            <h3 className="text-xl font-bold">
              Add Inventory Item
            </h3>

            <p className="text-emerald-50/80 text-sm">
              AI-powered food expiry risk prediction
            </p>

          </div>

          <button
            onClick={onClose}
            disabled={isPredicting}
            className="p-2 hover:bg-white/10 rounded-xl transition-all disabled:opacity-50"
          >
            <X className="w-6 h-6" />
          </button>

        </div>


        {/* Form */}
        <form
          onSubmit={handleSubmit}
          className="p-8 space-y-5"
        >

          {/* Item Name */}
          <div className="space-y-2">

            <label className="text-sm font-bold text-slate-700">
              Item Name
            </label>

            <input
              required
              value={formData.item_name}
              onChange={(e) =>
                setFormData({
                  ...formData,
                  item_name: e.target.value
                })
              }
              className="w-full px-4 py-3 bg-slate-50 border border-slate-200 rounded-xl focus:ring-2 focus:ring-[#10B981] outline-none"
              placeholder="e.g. Sourdough Bread"
            />

          </div>


          {/* Category + Received Date */}
          <div className="grid grid-cols-2 gap-4">

            {/* Category */}
            <div className="space-y-2">

              <label className="text-sm font-bold text-slate-700">
                Category
              </label>

              <select
                value={formData.category}
                onChange={(e) =>
                  setFormData({
                    ...formData,
                    category: e.target.value
                  })
                }
                className="w-full px-4 py-3 bg-slate-50 border border-slate-200 rounded-xl focus:ring-2 focus:ring-[#10B981] outline-none"
              >

                {categories.map(c => (

                  <option
                    key={c}
                    value={c}
                  >
                    {c}
                  </option>

                ))}

              </select>

            </div>


            {/* Received Date */}
            <div className="space-y-2">

              <label className="text-sm font-bold text-slate-700">
                Received Date
              </label>

              <input
                type="date"
                required
                value={formData.received_date}
                onChange={(e) =>
                  setFormData({
                    ...formData,
                    received_date: e.target.value
                  })
                }
                className="w-full px-4 py-3 bg-slate-50 border border-slate-200 rounded-xl focus:ring-2 focus:ring-[#10B981] outline-none"
              />

            </div>

          </div>


          {/* Expiry Date + Daily Sale Rate */}
          <div className="grid grid-cols-2 gap-4">

            {/* Expiry Date */}
            <div className="space-y-2">

              <label className="text-sm font-bold text-slate-700">
                Expiry Date
              </label>

              <input
                type="date"
                required
                value={formData.expiry_date}
                onChange={(e) =>
                  setFormData({
                    ...formData,
                    expiry_date: e.target.value
                  })
                }
                className="w-full px-4 py-3 bg-slate-50 border border-slate-200 rounded-xl focus:ring-2 focus:ring-[#10B981] outline-none"
              />

            </div>


            {/* Daily Sale Rate */}
            <div className="space-y-2">

              <label className="text-sm font-bold text-slate-700">
                Daily Sale Rate
              </label>

              <input
                type="number"
                min="0"
                step="0.1"
                required
                value={formData.daily_sale_rate}
                onChange={(e) =>
                  setFormData({
                    ...formData,
                    daily_sale_rate:
                      Number(e.target.value)
                  })
                }
                className="w-full px-4 py-3 bg-slate-50 border border-slate-200 rounded-xl focus:ring-2 focus:ring-[#10B981] outline-none"
                placeholder="e.g. 10"
              />

            </div>

          </div>


          {/* Quantity + Unit */}
          <div className="grid grid-cols-2 gap-4">

            {/* Quantity */}
            <div className="space-y-2">

              <label className="text-sm font-bold text-slate-700">
                Quantity
              </label>

              <input
                type="number"
                min="0.1"
                step="0.1"
                required
                value={
                  isNaN(formData.quantity)
                    ? ''
                    : formData.quantity
                }
                onChange={(e) => {

                  const val =
                    parseFloat(e.target.value);

                  setFormData({
                    ...formData,
                    quantity:
                      isNaN(val)
                        ? 0
                        : val
                  });

                }}
                className="w-full px-4 py-3 bg-slate-50 border border-slate-200 rounded-xl focus:ring-2 focus:ring-[#10B981] outline-none"
              />

            </div>


            {/* Unit */}
            <div className="space-y-2">

              <label className="text-sm font-bold text-slate-700">
                Unit
              </label>

              <select
                value={formData.unit}
                onChange={(e) =>
                  setFormData({
                    ...formData,
                    unit: e.target.value
                  })
                }
                className="w-full px-4 py-3 bg-slate-50 border border-slate-200 rounded-xl focus:ring-2 focus:ring-[#10B981] outline-none"
              >

                {units.map(u => (

                  <option
                    key={u}
                    value={u}
                  >
                    {u}
                  </option>

                ))}

              </select>

            </div>

          </div>


          {/* ML Information */}
          <div className="bg-emerald-50 border border-emerald-100 rounded-xl p-3">

            <p className="text-xs text-emerald-700">

              <span className="font-bold">
                AI Prediction:
              </span>{' '}

              FoodBridge will analyze the inventory
              using the XGBoost ML model before saving.

            </p>

          </div>


          {/* Submit */}
          <button
            type="submit"
            disabled={isPredicting}
            className="w-full py-4 bg-[#10B981] hover:bg-emerald-600 text-white font-bold rounded-xl shadow-lg shadow-emerald-200 transition-all mt-4 disabled:opacity-60 disabled:cursor-not-allowed"
          >

            {isPredicting
              ? 'Analyzing with AI...'
              : 'Analyze & Save Item'}

          </button>

        </form>

      </motion.div>

    </div>

  );
}
