import React, { useState, useRef, useEffect } from 'react';
import { useParking } from '../context/ParkingContext';
import { analyzeParkingImage } from '../services/geminiService';
import SlotCard from '../components/SlotCard';
import { SlotStatus, ParkingSlot } from '../types';
import { Camera, Cpu, Settings, RefreshCw, MessageSquareWarning, Check, X, Play, Square, Activity, Zap, Timer } from 'lucide-react';

const AdminDashboard: React.FC = () => {
  const { slots, updateSlotStatus, resetSlot, addNotification, reports, resolveReport } = useParking();
  const [isAnalyzing, setIsAnalyzing] = useState(false);
  const [selectedSlotId, setSelectedSlotId] = useState<string | null>(null);
  const fileInputRef = useRef<HTMLInputElement>(null);
  
  // Automation State
  const [autoMonitor, setAutoMonitor] = useState(false);

  // AUTOMATION LOOP
  useEffect(() => {
    let interval: ReturnType<typeof setInterval>;

    if (autoMonitor) {
      interval = setInterval(() => {
        const now = Date.now();

        // 1. AUTO-ENTRY: Find BOOKED slots and mark them OCCUPIED (Simulate driver arriving)
        slots.forEach(slot => {
          if (slot.status === SlotStatus.BOOKED && slot.bookedAt) {
            // If booked more than 5 seconds ago, simulate arrival
            if (now - slot.bookedAt > 5000 && Math.random() > 0.3) {
              updateSlotStatus(slot.id, SlotStatus.OCCUPIED);
              addNotification('success', `Auto-Entry: Vehicle detected in ${slot.label}`);
            }
          }
        });

        // 2. AUTO-EXIT: Find OCCUPIED slots and randomly free them (Simulate driver leaving)
        slots.forEach(slot => {
          if (slot.status === SlotStatus.OCCUPIED && slot.occupiedAt) {
             // Random exit chance
             if (Math.random() > 0.95) { // Low probability per tick to keep slots occupied for a while
                const durationMs = now - slot.occupiedAt;
                const durationHours = Math.max(1, Math.ceil(durationMs / (1000 * 60 * 60)));
                const cost = durationHours * 50;
                
                resetSlot(slot.id);
                addNotification('info', `Auto-Exit: ${slot.label} is now FREE. Bill: ₹${cost}`);
             }
          }
        });

      }, 3000); // Check every 3 seconds
    }

    return () => clearInterval(interval);
  }, [autoMonitor, slots, updateSlotStatus, resetSlot, addNotification]);

  const handleSimulateOccupancy = (slot: ParkingSlot) => {
    if (slot.status === SlotStatus.OCCUPIED) {
       // Manual exit simulation
       const now = Date.now();
       const startTime = slot.occupiedAt || now;
       const durationMs = now - startTime;
       const durationHours = Math.max(1, Math.ceil(durationMs / (1000 * 60 * 60)));
       const cost = durationHours * 50;
       
       addNotification('success', `Car Exited ${slot.label}. Total Time: ${durationHours}hr. Bill: ₹${cost}`);
       resetSlot(slot.id);
    } else {
       // Manual entry simulation
       updateSlotStatus(slot.id, SlotStatus.OCCUPIED);
       addNotification('success', `Car Detected in ${slot.label}`);
    }
  };

  const handleFileUpload = async (event: React.ChangeEvent<HTMLInputElement>) => {
    const file = event.target.files?.[0];
    if (!file || !selectedSlotId) return;

    setIsAnalyzing(true);
    addNotification('info', 'Analyzing frame...');

    const reader = new FileReader();
    reader.onloadend = async () => {
      const base64String = reader.result as string;
      const base64Data = base64String.split(',')[1];

      try {
        const result = await analyzeParkingImage(base64Data);
        if (result.isOccupied) {
           updateSlotStatus(selectedSlotId, SlotStatus.OCCUPIED);
           addNotification('success', `AI: Occupied (${Math.round(result.confidence * 100)}%)`);
        } else {
           resetSlot(selectedSlotId);
           addNotification('info', `AI: Empty Slot`);
        }
      } catch (error) {
        addNotification('error', 'AI Analysis Failed.');
      } finally {
        setIsAnalyzing(false);
        setSelectedSlotId(null);
        if (fileInputRef.current) fileInputRef.current.value = '';
      }
    };
    reader.readAsDataURL(file);
  };

  const triggerCameraSim = (slotId: string) => {
    setSelectedSlotId(slotId);
    fileInputRef.current?.click();
  };

  return (
    <div className="space-y-8 pb-12 relative">
      <div className="bg-slate-900 text-white p-6 rounded-2xl shadow-xl border border-slate-700 transition-shadow hover:shadow-2xl">
        <div className="flex flex-col md:flex-row md:items-center justify-between gap-4">
          <div className="flex items-center gap-3">
            <div className="p-2 bg-blue-600 rounded-lg shadow-lg shadow-blue-900/50">
              <Cpu className="w-6 h-6" />
            </div>
            <div>
              <h1 className="text-2xl font-bold tracking-tight">Admin Control Center</h1>
              <p className="text-slate-400 text-sm">Automated Parking Management System</p>
            </div>
          </div>

          <div className="flex items-center gap-4">
             <button
               onClick={() => setAutoMonitor(!autoMonitor)}
               className={`flex items-center gap-2 px-6 py-3 rounded-xl font-bold shadow-lg transition-all duration-300 transform hover:scale-105 ${autoMonitor ? 'bg-green-500 hover:bg-green-600 text-white animate-pulse shadow-green-500/30' : 'bg-slate-700 hover:bg-slate-600 text-slate-200 hover:shadow-xl'}`}
             >
               {autoMonitor ? <Activity className="w-5 h-5" /> : <Play className="w-5 h-5" />}
               {autoMonitor ? 'SYSTEM AUTOMATION: ON' : 'START SIMULATION'}
             </button>
          </div>
        </div>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-3 gap-8">
        
        {/* Left: Slot Controls */}
        <div className="lg:col-span-2 space-y-6">
           <div className="bg-white p-6 rounded-2xl shadow-sm border border-slate-200 transition-all hover:shadow-md">
             <div className="flex justify-between items-center mb-6">
                <h2 className="font-bold text-lg text-slate-800 flex items-center gap-2">
                  <Settings className="w-5 h-5 text-slate-500" />
                  Live Lot Status
                </h2>
                <div className="flex items-center gap-2 text-xs font-medium text-slate-600 bg-slate-100 px-3 py-1.5 rounded-full">
                  <Timer className="w-3 h-3" /> Real-time Updates
                </div>
             </div>
             
             <div className="grid grid-cols-2 md:grid-cols-3 gap-6">
              {slots.map((slot) => (
                <div key={slot.id} className="relative group transition-transform hover:-translate-y-1 duration-200 ease-out">
                   <SlotCard 
                      slot={slot} 
                      isAdmin={true} 
                      onClick={() => handleSimulateOccupancy(slot)} 
                   />
                   <button
                      onClick={(e) => { e.stopPropagation(); triggerCameraSim(slot.id); }}
                      className="absolute -top-3 -right-2 bg-blue-600 text-white p-2 rounded-full shadow-lg opacity-0 group-hover:opacity-100 transition-all hover:bg-blue-700 hover:scale-110 z-10"
                      title="Upload Camera Frame"
                   >
                      <Camera className="w-4 h-4" />
                   </button>
                </div>
              ))}
             </div>
             <input type="file" ref={fileInputRef} className="hidden" accept="image/*" onChange={handleFileUpload} />
           </div>

           {/* User Reports Section */}
           {reports.filter(r => r.status === 'pending').length > 0 && (
             <div className="bg-white p-6 rounded-2xl shadow-sm border-l-4 border-yellow-500 animate-slideDown">
                <h2 className="font-bold text-lg text-slate-800 flex items-center gap-2 mb-4">
                  <MessageSquareWarning className="w-5 h-5 text-yellow-500" />
                  User Reports (Pending)
                </h2>
                <div className="space-y-4">
                  {reports.filter(r => r.status === 'pending').map((report) => (
                    <div key={report.id} className="flex flex-col md:flex-row gap-4 bg-slate-50 p-4 rounded-xl border border-slate-200 hover:shadow-md transition-shadow">
                       <img src={`data:image/jpeg;base64,${report.imageUrl}`} alt="Evidence" className="w-32 h-24 object-cover rounded-lg bg-slate-200 shadow-sm" />
                       <div className="flex-grow">
                         <div className="font-bold text-slate-800 text-lg mb-1">{report.slotLabel} Reported Empty</div>
                         <p className="text-sm text-slate-500 mb-3">User claims this slot is available but marked occupied.</p>
                         <div className="flex gap-2">
                           <button 
                             onClick={() => resolveReport(report.id, 'accept')}
                             className="flex items-center gap-1 bg-green-600 text-white px-4 py-2 rounded-lg text-sm font-bold hover:bg-green-700 shadow-sm transition-colors"
                           >
                             <Check className="w-4 h-4" /> Mark Available
                           </button>
                           <button 
                             onClick={() => resolveReport(report.id, 'reject')}
                             className="flex items-center gap-1 bg-red-100 text-red-700 px-4 py-2 rounded-lg text-sm font-bold hover:bg-red-200 transition-colors"
                           >
                             <X className="w-4 h-4" /> Reject
                           </button>
                         </div>
                       </div>
                    </div>
                  ))}
                </div>
             </div>
           )}
        </div>

        {/* Right: Status Panel */}
        <div className="space-y-6">
           <div className="bg-white p-6 rounded-2xl border border-slate-200 shadow-sm hover:shadow-md transition-shadow">
             <h3 className="font-bold text-slate-800 mb-6 flex items-center gap-2 border-b border-slate-100 pb-3">
                <RefreshCw className="w-5 h-5 text-green-600" />
                System Analytics
             </h3>
             <ul className="space-y-4 text-sm">
               <li className="flex justify-between items-center">
                 <span className="text-slate-500 font-medium">Total Slots</span>
                 <span className="font-bold bg-slate-100 px-3 py-1 rounded-full text-slate-700">{slots.length}</span>
               </li>
               <li className="flex justify-between items-center">
                 <span className="text-slate-500 font-medium">Occupied</span>
                 <span className="font-bold bg-red-100 px-3 py-1 rounded-full text-red-700">{slots.filter(s => s.status === SlotStatus.OCCUPIED).length}</span>
               </li>
               <li className="flex justify-between items-center">
                 <span className="text-slate-500 font-medium">Est. Hourly Revenue</span>
                 <span className="font-bold bg-green-100 px-3 py-1 rounded-full text-green-700">₹{slots.filter(s => s.status === SlotStatus.OCCUPIED).length * 50}</span>
               </li>
             </ul>
           </div>
           
           <div className={`p-6 rounded-2xl border shadow-sm transition-all hover:shadow-md ${autoMonitor ? 'bg-green-50 border-green-200' : 'bg-blue-50 border-blue-200'}`}>
              <div className="flex items-center gap-2 mb-3">
                 {autoMonitor ? <Zap className="w-5 h-5 text-green-600 fill-current animate-pulse" /> : <Activity className="w-5 h-5 text-blue-600" />}
                 <h4 className={`font-bold text-base ${autoMonitor ? 'text-green-800' : 'text-blue-800'}`}>
                   {autoMonitor ? 'Simulation Active' : 'Automation Standby'}
                 </h4>
              </div>
              <p className={`text-sm leading-relaxed ${autoMonitor ? 'text-green-700' : 'text-blue-700'}`}>
                 {autoMonitor 
                   ? 'System is automatically handling entry/exit events. Sit back and watch!' 
                   : 'Enable simulation to automatically process vehicle entries and exits for testing purposes.'}
              </p>
           </div>
        </div>

      </div>
    </div>
  );
};

export default AdminDashboard;