import { createContext, useContext, useMemo, useState, type ReactNode } from "react";
import { getAppData, saveAppData } from "../lib/storage";
import type { AppData } from "../types";

type AppDataContextValue = {
  data: AppData;
  updateData: (updater: (current: AppData) => AppData) => void;
  replaceData: (next: AppData) => void;
};

const AppDataContext = createContext<AppDataContextValue | null>(null);

export function AppDataProvider({ children }: { children: ReactNode }) {
  const [data, setData] = useState<AppData>(() => getAppData());

  const value = useMemo<AppDataContextValue>(() => ({
    data,
    updateData(updater) {
      setData((current) => {
        const next = updater(current);
        saveAppData(next);
        return next;
      });
    },
    replaceData(next) {
      saveAppData(next);
      setData(next);
    },
  }), [data]);

  return <AppDataContext.Provider value={value}>{children}</AppDataContext.Provider>;
}

export function useAppData() {
  const context = useContext(AppDataContext);
  if (!context) throw new Error("useAppData 必须在 AppDataProvider 内使用");
  return context;
}
