import React, { createContext, useContext, useState, ReactNode, useCallback, useEffect } from 'react';
import { ParkingSlot, SlotStatus, Notification, Report, UserRole, Ticket, UserProfile, NearbyParking } from '../types';

interface ParkingContextType {
  slots: ParkingSlot[];
  bookSlot: (slotId: string, vehicleNumber: string) => void;
  checkIn: (slotId: string) => void;
  checkOut: (slotId: string) => void;
  processQRScan: (qrData: string) => { success: boolean; message: string; type: 'entry' | 'exit' | 'error' };
  updateSlotStatus: (slotId: string, status: SlotStatus) => void;
  resetSlot: (slotId: string) => void;
  extendParking: (slotId: string, hours: number) => void;
  cancelBooking: (slotId: string) => void;
  
  notifications: Notification[];
  addNotification: (type: 'success' | 'error' | 'info', message: string) => void;
  removeNotification: (id: string) => void;

  userRole: UserRole;
  setUserRole: (role: UserRole) => void;
  isAdminLoggedIn: boolean;
  loginAdmin: () => void;
  logoutAdmin: () => void;

  reports: Report[];
  submitReport: (slotId: string, imageUrl: string) => void;
  resolveReport: (reportId: string, action: 'accept' | 'reject') => void;

  tickets: Ticket[];
  addTicket: (ticket: Ticket) => void;

  userProfile: UserProfile | null;
  registerUser: (profile: UserProfile) => void;
  updateUserProfile: (profile: Partial<UserProfile>) => void;
  nearbyParkingSpots: NearbyParking[];
}

const ParkingContext = createContext<ParkingContextType | undefined>(undefined);

const INITIAL_SLOTS: ParkingSlot[] = Array.from({ length: 12 }, (_, i) => ({
  id: `slot-${i + 1}`,
  label: `P-${i + 1}`,
  status: Math.random() > 0.6 ? SlotStatus.OCCUPIED : SlotStatus.AVAILABLE,
  distance: 10 + (i * 5),
  occupiedAt: Math.random() > 0.6 ? Date.now() - Math.floor(Math.random() * 10000000) : undefined,
  vehicleNumber: Math.random() > 0.6 ? `TN-0${i}-AB-${1000+i}` : undefined,
  extendedHours: 0
}));

// Real Mumbai Coordinates Only
const MOCK_NEARBY_PARKING: NearbyParking[] = [
  { id: 'nb-1', name: 'Dadar Station West', distanceKm: 1.2, pricePerHour: 40, availableSpots: 15, area: 'Dadar, Mumbai', coordinates: { lat: 19.0178, lng: 72.8478 } },
  { id: 'nb-2', name: 'Phoenix Palladium', distanceKm: 5.0, pricePerHour: 80, availableSpots: 42, area: 'Lower Parel, Mumbai', coordinates: { lat: 18.9934, lng: 72.8311 } },
  { id: 'nb-3', name: 'Bandra Kurla Complex', distanceKm: 8.5, pricePerHour: 60, availableSpots: 25, area: 'Bandra East, Mumbai', coordinates: { lat: 19.0668, lng: 72.8696 } },
  { id: 'nb-4', name: 'Juhu Beach Parking', distanceKm: 12.0, pricePerHour: 50, availableSpots: 8, area: 'Juhu, Mumbai', coordinates: { lat: 19.0988, lng: 72.8264 } },
  { id: 'nb-5', name: 'Gateway of India', distanceKm: 15.0, pricePerHour: 100, availableSpots: 5, area: 'Colaba, Mumbai', coordinates: { lat: 18.9220, lng: 72.8347 } },
  { id: 'nb-6', name: 'Infinity Mall', distanceKm: 14.5, pricePerHour: 45, availableSpots: 60, area: 'Andheri West, Mumbai', coordinates: { lat: 19.1411, lng: 72.8313 } },
];

const BOOKING_FEE = 50;

export const ParkingProvider: React.FC<{ children: ReactNode }> = ({ children }) => {
  // Initialize slots from localStorage or default
  const [slots, setSlots] = useState<ParkingSlot[]>(() => {
    const saved = localStorage.getItem('smartpark_slots');
    return saved ? JSON.parse(saved) : INITIAL_SLOTS;
  });

  const [notifications, setNotifications] = useState<Notification[]>([]);
  const [userRole, setUserRole] = useState<UserRole>(null);
  const [isAdminLoggedIn, setIsAdminLoggedIn] = useState(false);
  const [reports, setReports] = useState<Report[]>([]);
  
  // Initialize tickets from localStorage
  const [tickets, setTickets] = useState<Ticket[]>(() => {
    const saved = localStorage.getItem('smartpark_tickets');
    return saved ? JSON.parse(saved) : [];
  });

  // User Profile from LocalStorage
  const [userProfile, setUserProfile] = useState<UserProfile | null>(() => {
    const saved = localStorage.getItem('smartpark_user_profile');
    return saved ? JSON.parse(saved) : null;
  });

  // Persist slots, tickets, and user profile changes
  useEffect(() => {
    localStorage.setItem('smartpark_slots', JSON.stringify(slots));
  }, [slots]);

  useEffect(() => {
    localStorage.setItem('smartpark_tickets', JSON.stringify(tickets));
  }, [tickets]);

  useEffect(() => {
    if (userProfile) {
      localStorage.setItem('smartpark_user_profile', JSON.stringify(userProfile));
    }
  }, [userProfile]);

  // ------------------------------------------------------------------
  // AUTOMATIC SLOT RELEASE (The 15 Minute Rule with 10% Penalty)
  // ------------------------------------------------------------------
  const addNotification = useCallback((type: 'success' | 'error' | 'info', message: string) => {
    const id = Math.random().toString(36).substring(7);
    setNotifications((prev) => [...prev, { id, type, message }]);
    setTimeout(() => {
      setNotifications((prev) => prev.filter((n) => n.id !== id));
    }, 5000);
  }, []);

  useEffect(() => {
    const timer = setInterval(() => {
      setSlots((prevSlots) => {
        let hasChanges = false;
        const now = Date.now();
        const BOOKING_TIMEOUT = 15 * 60 * 1000; // 15 Minutes

        const newSlots = prevSlots.map((slot) => {
          if (slot.status === SlotStatus.BOOKED && slot.bookedAt) {
            if (now - slot.bookedAt > BOOKING_TIMEOUT) {
              hasChanges = true;
              
              // 10% Deduction Logic
              const refundAmount = BOOKING_FEE * 0.90; // 90% Refund (₹45)
              
              addNotification('info', `Time expired for ${slot.label}. Slot released. ₹${refundAmount} refunded (10% penalty deducted).`);
              
              return { 
                ...slot, 
                status: SlotStatus.AVAILABLE, 
                bookedAt: undefined, 
                vehicleNumber: undefined 
              };
            }
          }
          return slot;
        });

        return hasChanges ? newSlots : prevSlots;
      });
    }, 10000); // Check every 10 seconds

    return () => clearInterval(timer);
  }, [addNotification]);

  const removeNotification = (id: string) => {
    setNotifications((prev) => prev.filter((n) => n.id !== id));
  };

  const registerUser = (profile: UserProfile) => {
    setUserProfile(profile);
    addNotification('success', `Welcome, ${profile.name}! Registration complete.`);
  };

  const updateUserProfile = (updatedData: Partial<UserProfile>) => {
    if (userProfile) {
      const newProfile = { ...userProfile, ...updatedData };
      setUserProfile(newProfile);
      addNotification('success', 'Profile updated successfully.');
    }
  };

  const bookSlot = (slotId: string, vehicleNumber: string) => {
    setSlots((prev) =>
      prev.map((slot) =>
        slot.id === slotId
          ? { ...slot, status: SlotStatus.BOOKED, bookedAt: Date.now(), vehicleNumber, extendedHours: 0 }
          : slot
      )
    );
    addNotification('success', `Slot ${slotId} reserved! Check-in within 15 mins.`);
  };

  // ------------------------------------------------------------------
  // MANUAL CANCELLATION (100% Refund)
  // ------------------------------------------------------------------
  const cancelBooking = (slotId: string) => {
    const slot = slots.find(s => s.id === slotId);
    if (!slot || slot.status !== SlotStatus.BOOKED) return;

    setSlots((prev) =>
      prev.map((s) =>
        s.id === slotId
          ? { ...s, status: SlotStatus.AVAILABLE, bookedAt: undefined, vehicleNumber: undefined, extendedHours: 0 }
          : s
      )
    );
    
    // 100% Refund Logic
    addNotification('success', `Booking cancelled for ${slot.label}. Full ₹${BOOKING_FEE} refunded to source.`);
  };

  const checkIn = (slotId: string) => {
    const slot = slots.find(s => s.id === slotId);
    if (!slot) return;
    
    setSlots((prev) =>
      prev.map((s) =>
        s.id === slotId
          ? { ...s, status: SlotStatus.OCCUPIED, occupiedAt: Date.now(), bookedAt: undefined }
          : s
      )
    );
    addNotification('success', `Vehicle Confirmed: ${slot.vehicleNumber || 'Unknown'} in ${slot.label}.`);
  };

  const checkOut = (slotId: string) => {
    const slot = slots.find(s => s.id === slotId);
    if (!slot) return;

    setSlots((prev) =>
      prev.map((s) =>
        s.id === slotId
          ? { ...s, status: SlotStatus.AVAILABLE, occupiedAt: undefined, bookedAt: undefined, vehicleNumber: undefined, extendedHours: 0 }
          : s
      )
    );
  };

  const processQRScan = (qrData: string): { success: boolean; message: string; type: 'entry' | 'exit' | 'error' } => {
    try {
      const data = JSON.parse(qrData);
      if (!data.slotId || !data.action) return { success: false, message: 'Invalid QR Code Format', type: 'error' };

      const slot = slots.find(s => s.id === data.slotId);
      if (!slot) return { success: false, message: 'Slot not found', type: 'error' };

      if (data.action === 'ENTRY') {
        if (slot.status !== SlotStatus.BOOKED) {
           if (slot.status === SlotStatus.OCCUPIED && slot.vehicleNumber === data.vehicle) {
             return { success: true, message: 'Vehicle already checked in.', type: 'entry' };
           }
           return { success: false, message: `Slot is ${slot.status}, cannot check-in.`, type: 'error' };
        }
        checkIn(slot.id);
        return { success: true, message: `Check-in Successful for ${slot.label}`, type: 'entry' };
      }

      if (data.action === 'EXIT') {
        if (slot.status !== SlotStatus.OCCUPIED) return { success: false, message: 'Slot is not occupied.', type: 'error' };
        const now = Date.now();
        const durationMs = now - (slot.occupiedAt || now);
        const durationHours = Math.max(1, Math.ceil(durationMs / (1000 * 60 * 60)));
        const amount = durationHours * 50;

        const newTicket: Ticket = {
          slotId: slot.id,
          slotLabel: slot.label,
          vehicleNumber: slot.vehicleNumber || 'Unknown',
          entryTime: slot.occupiedAt || now,
          exitTime: now,
          durationHours: durationHours,
          amount: amount
        };
        addTicket(newTicket);
        checkOut(slot.id);
        return { success: true, message: `Exit Confirmed. Bill: ₹${amount}`, type: 'exit' };
      }
      return { success: false, message: 'Unknown Action', type: 'error' };
    } catch (e) {
      return { success: false, message: 'Failed to read QR Data', type: 'error' };
    }
  };

  const updateSlotStatus = (slotId: string, status: SlotStatus) => {
    setSlots((prev) =>
      prev.map((slot) =>
        slot.id === slotId
          ? {
              ...slot,
              status,
              occupiedAt: status === SlotStatus.OCCUPIED ? Date.now() : undefined,
              bookedAt: status === SlotStatus.AVAILABLE ? undefined : slot.bookedAt,
              extendedHours: 0
            }
          : slot
      )
    );
  };

  const resetSlot = (slotId: string) => {
    setSlots((prev) =>
      prev.map((slot) =>
        slot.id === slotId
          ? { ...slot, status: SlotStatus.AVAILABLE, bookedAt: undefined, occupiedAt: undefined, vehicleNumber: undefined, extendedHours: 0 }
          : slot
      )
    );
  };

  const extendParking = (slotId: string, hours: number) => {
    setSlots((prev) => 
      prev.map((s) => 
        s.id === slotId 
          ? { ...s, extendedHours: (s.extendedHours || 0) + hours } 
          : s
      )
    );
    addNotification('success', `Parking extended by ${hours} hours.`);
  };

  const loginAdmin = () => setIsAdminLoggedIn(true);
  const logoutAdmin = () => { setIsAdminLoggedIn(false); setUserRole(null); };

  const submitReport = (slotId: string, imageUrl: string) => {
    const slot = slots.find(s => s.id === slotId);
    if (!slot) return;
    const newReport: Report = {
      id: Math.random().toString(36).substring(7),
      slotId,
      slotLabel: slot.label,
      imageUrl,
      timestamp: Date.now(),
      status: 'pending'
    };
    setReports(prev => [newReport, ...prev]);
    addNotification('success', 'Report submitted to Admin for review.');
  };

  const resolveReport = (reportId: string, action: 'accept' | 'reject') => {
    setReports(prev => prev.map(r => r.id === reportId ? { ...r, status: action === 'accept' ? 'resolved' : 'rejected' } : r));
    if (action === 'accept') {
      const report = reports.find(r => r.id === reportId);
      if (report) {
        resetSlot(report.slotId);
        addNotification('success', `Report accepted. ${report.slotLabel} is now FREE.`);
      }
    } else {
      addNotification('info', 'Report rejected.');
    }
  };

  const addTicket = (ticket: Ticket) => setTickets((prev) => [ticket, ...prev]);

  return (
    <ParkingContext.Provider value={{ 
      slots, bookSlot, checkIn, checkOut, processQRScan, updateSlotStatus, resetSlot, extendParking, cancelBooking,
      notifications, addNotification, removeNotification,
      userRole, setUserRole, isAdminLoggedIn, loginAdmin, logoutAdmin,
      reports, submitReport, resolveReport,
      tickets, addTicket,
      userProfile, registerUser, updateUserProfile, nearbyParkingSpots: MOCK_NEARBY_PARKING
    }}>
      {children}
    </ParkingContext.Provider>
  );
};

export const useParking = () => {
  const context = useContext(ParkingContext);
  if (!context) throw new Error('useParking must be used within a ParkingProvider');
  return context;
};