import React, { useMemo } from 'react';
import { motion } from 'motion/react';
import { MapPin, Navigation } from 'lucide-react';

interface MapProps {
  origin: [number, number];
  destination?: [number, number];
  originLabel?: string;
  destLabel?: string;
}

export default function AppMap({ origin, destination, originLabel = 'Origin', destLabel = 'Destination' }: MapProps) {
  // Generate random positions for markers based on a simple layout
  const positions = useMemo(() => {
    // We want them reasonably far apart
    const x1 = 10 + Math.random() * 30; // 10-40%
    const y1 = 10 + Math.random() * 80; // 10-90%
    
    const x2 = 60 + Math.random() * 30; // 60-90%
    const y2 = 10 + Math.random() * 80; // 10-90%
    
    return {
      origin: { x: x1, y: y1 },
      dest: { x: x2, y: y2 }
    };
  }, [originLabel, destLabel]); // Re-randomize when labels change or on refresh

  const buildings = useMemo(() => {
    return Array.from({ length: 25 }).map((_, i) => ({
      id: i,
      x: Math.random() * 100,
      y: Math.random() * 100,
      w: 10 + Math.random() * 30,
      h: 10 + Math.random() * 40,
      opacity: 0.03 + Math.random() * 0.08
    }));
  }, []);

  const roads = useMemo(() => {
    return Array.from({ length: 12 }).map((_, i) => ({
      id: i,
      vertical: Math.random() > 0.5,
      pos: Math.random() * 100
    }));
  }, []);

  return (
    <div className="h-full w-full rounded-2xl overflow-hidden border border-slate-200 bg-slate-50 relative font-sans shadow-inner">
      {/* Grid Pattern Background */}
      <div className="absolute inset-0 opacity-[0.02]" style={{ backgroundImage: 'radial-gradient(#000 1px, transparent 1px)', backgroundSize: '30px 30px' }} />
      
      {/* Mock Roads */}
      {roads.map(road => (
        <div 
          key={road.id}
          className="absolute bg-slate-200/50"
          style={{
            left: road.vertical ? `${road.pos}%` : 0,
            top: road.vertical ? 0 : `${road.pos}%`,
            width: road.vertical ? '1px' : '100%',
            height: road.vertical ? '100%' : '1px',
          }}
        />
      ))}

      {/* Mock Buildings */}
      {buildings.map(b => (
        <div 
          key={b.id}
          className="absolute bg-slate-400 rounded-sm"
          style={{
            left: `${b.x}%`,
            top: `${b.y}%`,
            width: `${b.w}px`,
            height: `${b.h}px`,
            opacity: b.opacity
          }}
        />
      ))}

      {/* Origin Marker */}
      <motion.div 
        initial={{ scale: 0, opacity: 0 }}
        animate={{ scale: 1, opacity: 1 }}
        className="absolute z-20"
        style={{ left: `${positions.origin.x}%`, top: `${positions.origin.y}%`, transform: 'translate(-50%, -100%)' }}
      >
        <div className="relative flex flex-col items-center">
          <div className="bg-[#10B981] p-2.5 rounded-full shadow-lg text-white border-2 border-white">
            <MapPin className="w-5 h-5" />
          </div>
          <div className="mt-2 bg-white/95 backdrop-blur-sm px-2.5 py-1 rounded-lg shadow-xl border border-emerald-100 whitespace-nowrap">
            <p className="text-[10px] font-black uppercase text-emerald-900 tracking-wider">Donor: {originLabel}</p>
          </div>
        </div>
      </motion.div>

      {/* Destination Marker & Route */}
      {destination && (
        <>
          <svg className="absolute inset-0 w-full h-full z-10 pointer-events-none">
            <motion.path 
              d={`M ${positions.origin.x}% ${positions.origin.y}% Q ${(positions.origin.x + positions.dest.x) / 2}% ${(positions.origin.y + positions.dest.y) / 2 - 10}%, ${positions.dest.x}% ${positions.dest.y}%`} 
              stroke="#10B981" 
              strokeWidth="3" 
              fill="transparent" 
              strokeDasharray="10 6"
              initial={{ pathLength: 0, opacity: 0 }}
              animate={{ pathLength: 1, opacity: 0.4 }}
              transition={{ duration: 2, ease: "easeInOut" }}
            />
          </svg>

          <motion.div 
            initial={{ scale: 0, opacity: 0 }}
            animate={{ scale: 1, opacity: 1 }}
            transition={{ delay: 0.5 }}
            className="absolute z-20"
            style={{ left: `${positions.dest.x}%`, top: `${positions.dest.y}%`, transform: 'translate(-50%, -100%)' }}
          >
            <div className="relative flex flex-col items-center">
              <div className="bg-amber-500 p-2.5 rounded-full shadow-lg text-white border-2 border-white">
                <MapPin className="w-5 h-5" />
              </div>
              <div className="mt-2 bg-white/95 backdrop-blur-sm px-2.5 py-1 rounded-lg shadow-xl border border-amber-100 whitespace-nowrap">
                <p className="text-[10px] font-black uppercase text-amber-900 tracking-wider">Receiver: {destLabel}</p>
              </div>
            </div>
          </motion.div>

          {/* Delivery Vehicle Animation */}
          <motion.div
            className="absolute z-30 text-emerald-600 bg-white p-2 rounded-full shadow-xl border border-emerald-50 cursor-pointer hover:scale-110 transition-transform"
            animate={{
              left: [`${positions.origin.x}%`, `${positions.dest.x}%`],
              top: [`${positions.origin.y}%`, `${positions.dest.y}%`],
              rotate: [0, 360]
            }}
            transition={{
              duration: 15,
              repeat: Infinity,
              ease: "linear"
            }}
          >
            <Navigation className="w-4 h-4 fill-emerald-500" />
          </motion.div>
        </>
      )}

      {/* Simulation Info */}
      <div className="absolute top-4 right-4 z-40 bg-slate-900/80 backdrop-blur-md px-3 py-1.5 rounded-xl border border-white/10 shadow-2xl flex flex-col gap-1">
        <div className="flex items-center gap-2">
          <span className="w-1.5 h-1.5 rounded-full bg-emerald-400 animate-pulse" />
          <span className="text-[8px] font-black text-white uppercase tracking-[0.2em] leading-none">Global Network Active</span>
        </div>
        <p className="text-[7px] text-white/50 font-mono tracking-widest leading-none">LOGISTICS_SIM_V2.0</p>
      </div>
    </div>
  );
}
