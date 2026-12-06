import React, { createContext, useContext, useEffect, useState } from 'react';
import NetInfo, { NetInfoState } from '@react-native-community/netinfo';

interface NetworkContextValue {
  isConnected: boolean;
  isInternetReachable: boolean;
  connectionType: string;
}

const NetworkContext = createContext<NetworkContextValue>({
  isConnected: true,
  isInternetReachable: true,
  connectionType: 'unknown',
});

export const NetworkProvider: React.FC<{ children: React.ReactNode }> = ({ children }) => {
  const [state, setState] = useState<NetworkContextValue>({
    isConnected: true,
    isInternetReachable: true,
    connectionType: 'unknown',
  });

  useEffect(() => {
    const updateFromNetInfo = (netState: NetInfoState) => {
      setState({
        isConnected: Boolean(netState.isConnected),
        isInternetReachable: netState.isInternetReachable !== false,
        connectionType: netState.type,
      });
    };

    NetInfo.fetch().then(updateFromNetInfo).catch(() => {});
    const unsubscribe = NetInfo.addEventListener(updateFromNetInfo);
    return () => unsubscribe();
  }, []);

  return <NetworkContext.Provider value={state}>{children}</NetworkContext.Provider>;
};

export function useNetwork(): NetworkContextValue {
  return useContext(NetworkContext);
}
