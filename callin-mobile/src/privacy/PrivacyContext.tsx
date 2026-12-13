import React, {createContext, useCallback, useContext, useEffect, useMemo, useState} from 'react';
import AsyncStorage from '@react-native-async-storage/async-storage';

const STORAGE_KEY = 'callin.privacy.hidePhotos';

type PrivacyState = {
  hidePhotos: boolean;
  setHidePhotos: (value: boolean) => Promise<void>;
};

const PrivacyContext = createContext<PrivacyState>({
  hidePhotos: false,
  setHidePhotos: async () => undefined,
});

export function PrivacyProvider({children}: {children: React.ReactNode}) {
  const [hidePhotos, setHidePhotosState] = useState(false);

  useEffect(() => {
    AsyncStorage.getItem(STORAGE_KEY)
      .then(value => setHidePhotosState(value === 'true'))
      .catch(() => undefined);
  }, []);

  const setHidePhotos = useCallback(async (value: boolean) => {
    await AsyncStorage.setItem(STORAGE_KEY, String(value));
    setHidePhotosState(value);
  }, []);

  const value = useMemo(() => ({hidePhotos, setHidePhotos}), [hidePhotos, setHidePhotos]);
  return <PrivacyContext.Provider value={value}>{children}</PrivacyContext.Provider>;
}

export function usePrivacy(): PrivacyState {
  return useContext(PrivacyContext);
}
