import { create } from 'zustand';

const useStore = create((set) => ({
  isConnected: false,
  deviceName: null,
  setConnected: (isConnected, deviceName = null) => set({ isConnected, deviceName }),
}));

export default useStore; 
