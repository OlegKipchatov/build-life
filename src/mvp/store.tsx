import { createContext, useContext, useEffect, useState, type ReactNode } from "react";
import { readData, saveData, STORAGE_KEY, type Data } from "./model";

const Context = createContext<{
  data: Data;
  error: string;
  update: (change: (data: Data) => void) => boolean;
} | null>(null);

export const MvpStore = ({ children }: { children: ReactNode }) => {
  const [initial] = useState(() => {
    try {
      return { data: readData(localStorage), error: "" };
    } catch {
      return { data: { name: "", goals: [] }, error: "Не удалось прочитать сохранённые данные." };
    }
  });
  const [data, setData] = useState(initial.data);
  const [error, setError] = useState(initial.error);
  useEffect(() => {
    const sync = (event: StorageEvent) => {
      if (event.storageArea !== localStorage || (event.key !== STORAGE_KEY && event.key !== null)) return;
      try {
        setData(readData(localStorage));
        setError("");
      } catch {
        setError("Не удалось прочитать сохранённые данные.");
      }
    };
    window.addEventListener("storage", sync);
    return () => window.removeEventListener("storage", sync);
  }, []);
  const update = (change: (data: Data) => void) => {
    try {
      setData(saveData(localStorage, change));
      setError("");
      return true;
    } catch {
      setError("Не удалось сохранить изменения. Проверьте доступ к локальному хранилищу.");
      return false;
    }
  };
  return <Context value={{ data, error, update }}>{children}</Context>;
};

export const useMvp = () => {
  const store = useContext(Context);
  if (!store) throw new Error("Missing MvpStore");
  return store;
};
