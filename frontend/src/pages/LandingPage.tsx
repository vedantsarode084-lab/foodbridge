import React from 'react';
import { useNavigate } from 'react-router-dom';
import { motion } from 'motion/react';
import { ArrowRight, HeartPulse, Leaf, Globe, ShieldCheck } from 'lucide-react';

export default function LandingPage() {
  const navigate = useNavigate();

  return (
    <div className="min-h-screen bg-white font-sans text-slate-900 selection:bg-emerald-100 selection:text-emerald-900 overflow-x-hidden">
      {/* Navigation */}
      <nav className="fixed top-0 left-0 right-0 z-50 bg-white/80 backdrop-blur-md border-b border-slate-100">
        <div className="max-w-7xl mx-auto px-6 h-20 flex items-center justify-between">
          <div className="flex items-center gap-2.5">
            <div className="bg-[#10B981] p-2 rounded-xl text-white shadow-lg shadow-emerald-200">
              <Leaf className="w-6 h-6" />
            </div>
            <span className="text-xl font-black tracking-tight text-slate-800">FoodBridge</span>
          </div>
          
          <div className="hidden md:flex items-center gap-10">
            <a href="#how-it-works" className="text-sm font-bold text-slate-500 hover:text-[#10B981] transition-colors">How it Works</a>
            <a href="#impact" className="text-sm font-bold text-slate-500 hover:text-[#10B981] transition-colors">Impact</a>
            <button 
              onClick={() => navigate('/login')}
              className="text-sm font-bold text-slate-500 hover:text-[#10B981] transition-colors"
            >
              Login
            </button>
            <button 
              onClick={() => navigate('/register')}
              className="px-6 py-2.5 bg-[#10B981] text-white text-sm font-black rounded-full shadow-lg shadow-emerald-200 hover:scale-105 active:scale-95 transition-all"
            >
              Get Started
            </button>
          </div>
        </div>
      </nav>

      {/* Hero Section */}
      <section className="pt-32 pb-20 px-6">
        <div className="max-w-7xl mx-auto text-center relative">
          {/* Subtle Background Glow */}
          <div className="absolute top-1/2 left-1/2 -translate-x-1/2 -translate-y-1/2 w-[600px] h-[600px] bg-emerald-50 rounded-full blur-[120px] -z-10 opacity-60" />
          
          <motion.div
            initial={{ opacity: 0, y: 20 }}
            animate={{ opacity: 1, y: 0 }}
            className="inline-flex items-center gap-2 px-4 py-2 bg-emerald-50 rounded-full text-[#059669] text-xs font-black uppercase tracking-widest mb-10 border border-emerald-100"
          >
            <Leaf className="w-3.5 h-3.5" />
            Reducing Food Waste, One Donation at a Time
          </motion.div>

          <motion.h1 
            initial={{ opacity: 0, y: 20 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ delay: 0.1 }}
            className="text-5xl md:text-8xl font-black leading-[1.1] text-slate-900 tracking-tight mb-6"
          >
            Don't Waste Food. <br />
            <span className="text-[#10B981]">Donate It.</span>
          </motion.h1>

          <motion.p 
            initial={{ opacity: 0, y: 20 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ delay: 0.2 }}
            className="max-w-2xl mx-auto text-slate-500 text-lg md:text-xl font-medium leading-relaxed mb-12"
          >
            FoodBridge connects supermarkets, bakeries, and marts with local NGOs to automate near-expiry food donations and optimize delivery routes.
          </motion.p>

          <motion.div 
            initial={{ opacity: 0, y: 20 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ delay: 0.3 }}
            className="flex flex-col sm:flex-row items-center justify-center gap-4"
          >
            <button 
              onClick={() => {
                // Pre-select supermarket role in login/register if possible, or just go to register
                navigate('/register');
              }}
              className="w-full sm:w-auto px-8 py-4 bg-[#10B981] text-white font-black rounded-2xl shadow-xl shadow-emerald-200 hover:scale-105 active:scale-95 transition-all flex items-center justify-center gap-3 hover:bg-emerald-600"
            >
              I'm a Supermarket
              <ArrowRight className="w-5 h-5" />
            </button>
            <button 
              onClick={() => navigate('/register')}
              className="w-full sm:w-auto px-10 py-4 bg-white text-slate-800 font-black rounded-2xl shadow-sm border border-slate-200 hover:border-emerald-500 transition-all flex items-center justify-center gap-3 hover:bg-slate-50"
            >
              I'm an NGO
              <HeartPulse className="w-5 h-5 text-[#EF4444]" />
            </button>
          </motion.div>
        </div>
      </section>

      {/* Features/Stats Section (Optional but adds credibility) */}
      <section id="impact" className="py-20 bg-slate-50">
        <div className="max-w-7xl mx-auto px-6 grid grid-cols-1 md:grid-cols-3 gap-12">
          {[
            { 
              icon: Globe, 
              title: "Global Impact", 
              desc: "Preventing over 1.3 billion tons of annual food waste through efficient local logistics.",
              color: "text-blue-500",
              bg: "bg-blue-50"
            },
            { 
              icon: ShieldCheck, 
              title: "Safe & Verified", 
              desc: "All partner NGOs and supermarkets are strictly verified to ensure food safety standards.",
              color: "text-emerald-500",
              bg: "bg-emerald-50"
            },
            { 
              icon: HeartPulse, 
              title: "Feeding Hope", 
              desc: "Diverting surplus high-quality food directly to those who need it most in our communities.",
              color: "text-rose-500",
              bg: "bg-rose-50"
            }
          ].map((item, i) => (
            <motion.div
              key={i}
              initial={{ opacity: 0, y: 20 }}
              whileInView={{ opacity: 1, y: 0 }}
              viewport={{ once: true }}
              transition={{ delay: i * 0.1 }}
              className="p-8 bg-white rounded-3xl border border-slate-100 shadow-sm hover:shadow-xl transition-all"
            >
              <div className={`w-14 h-14 ${item.bg} ${item.color} rounded-2xl flex items-center justify-center mb-6`}>
                <item.icon className="w-7 h-7" />
              </div>
              <h3 className="text-xl font-black text-slate-800 mb-3">{item.title}</h3>
              <p className="text-slate-500 font-medium leading-relaxed">{item.desc}</p>
            </motion.div>
          ))}
        </div>
      </section>

      {/* Trust Quote */}
      <section className="py-24 px-6 border-t border-slate-100">
        <div className="max-w-3xl mx-auto text-center">
          <p className="text-3xl md:text-4xl font-black italic text-slate-400 mb-8 leading-tight">
            "Food waste is a logistics problem. We're solving it with <span className="text-emerald-500">automation and empathy</span>."
          </p>
          <div className="flex items-center justify-center gap-4">
            <div className="w-12 h-12 bg-slate-200 rounded-full" />
            <div className="text-left font-bold">
              <p className="text-slate-800">Sarah Jenkins</p>
              <p className="text-slate-400 text-sm">Sustainability Lead, Global Mart</p>
            </div>
          </div>
        </div>
      </section>

      {/* Footer */}
      <footer className="py-12 bg-white border-t border-slate-100">
        <div className="max-w-7xl mx-auto px-6 flex flex-col md:flex-row items-center justify-between gap-8">
          <div className="flex items-center gap-2.5">
            <div className="bg-slate-800 p-1.5 rounded-lg text-white">
              <Leaf className="w-4 h-4" />
            </div>
            <span className="font-black text-slate-800 uppercase tracking-tighter">FoodBridge</span>
          </div>
          <p className="text-slate-400 text-sm font-bold">
            © 2026 FoodBridge. All rights reserved.
          </p>
          <div className="flex gap-8">
            <a href="#" className="text-xs font-black uppercase text-slate-400 hover:text-emerald-500 tracking-widest">Privacy</a>
            <a href="#" className="text-xs font-black uppercase text-slate-400 hover:text-emerald-500 tracking-widest">Terms</a>
            <a href="#" className="text-xs font-black uppercase text-slate-400 hover:text-emerald-500 tracking-widest">Contact</a>
          </div>
        </div>
      </footer>
    </div>
  );
}
