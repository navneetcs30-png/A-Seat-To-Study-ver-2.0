import React, { createContext, useContext, useState, useEffect } from 'react';

const TimeContext = createContext(null);

export function TimeProvider({ children }) {
  // Format YYYY-MM-DD
  const getTodayStr = () => new Date().toISOString().split('T')[0];
  
  // Format current HH:MM
  const getCurrentTimeStr = () => {
    const now = new Date();
    return `${String(now.getHours()).padStart(2, '0')}:${String(now.getMinutes()).padStart(2, '0')}`;
  };

  const [isLive, setIsLive] = useState(true);
  const [selectedDate, setSelectedDate] = useState(getTodayStr());
  const [simulatedTime, setSimulatedTime] = useState('10:30'); // Default daytime demo slot
  const [currentTime, setCurrentTime] = useState(getCurrentTimeStr());

  // Real-time ticking clock
  useEffect(() => {
    const interval = setInterval(() => {
      const nowStr = getCurrentTimeStr();
      setCurrentTime(nowStr);
    }, 15000); // update every 15s

    return () => clearInterval(interval);
  }, []);

  // Determine which time to query backend with
  const effectiveTime = isLive ? currentTime : simulatedTime;
  
  // Format HH:MM to 12-hour display e.g. "10:30 AM"
  const format12H = (timeStr) => {
    if (!timeStr) return '';
    const [h, m] = timeStr.split(':').map(Number);
    const period = h >= 12 ? 'PM' : 'AM';
    const hour = h % 12 === 0 ? 12 : h % 12;
    return `${hour}:${String(m).padStart(2, '0')} ${period}`;
  };

  const isOperatingHour = (timeStr) => {
    const [h] = timeStr.split(':').map(Number);
    return h >= 9 && h < 17;
  };

  const value = {
    isLive,
    setIsLive,
    selectedDate,
    setSelectedDate,
    simulatedTime,
    setSimulatedTime,
    effectiveTime,
    currentTime,
    displayTime: format12H(effectiveTime),
    isOperating: isOperatingHour(effectiveTime),
    format12H,
    resetToLive: () => {
      setIsLive(true);
      setSelectedDate(getTodayStr());
    },
    setPresetTime: (timeStr) => {
      setSimulatedTime(timeStr);
      setIsLive(false);
    }
  };

  return <TimeContext.Provider value={value}>{children}</TimeContext.Provider>;
}

export function useTime() {
  const context = useContext(TimeContext);
  if (!context) {
    throw new Error('useTime must be used within a TimeProvider');
  }
  return context;
}
