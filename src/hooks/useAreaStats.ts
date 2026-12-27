import { useState, useEffect } from "react";
import { collection, onSnapshot, getDocs } from "firebase/firestore";
import { db, handleFirestoreError, isTransientFirestoreError, OperationType } from "../lib/firebase";
import { COLLECTIONS } from "../constants";

export interface AreaStat {
  area: string;
  count: number;
}

export function useAreaStats(realtime: boolean = true, enabled: boolean = true) {
  const [stats, setStats] = useState<AreaStat[]>([]);
  const [loading, setLoading] = useState(enabled);

  useEffect(() => {
    if (!enabled) {
      setLoading(false);
      return;
    }

    setLoading(true);
    const colRef = collection(db, COLLECTIONS.AREA_STATS);

    if (realtime) {
      const unsubscribe = onSnapshot(
        colRef,
        (snapshot) => {
          const data = snapshot.docs.map(doc => doc.data() as AreaStat);
          setStats(data.sort((a, b) => b.count - a.count));
          setLoading(false);
        },
        (err) => {
          setLoading(false);
          if (isTransientFirestoreError(err)) {
            console.warn("Area stats listener waiting for network:", err);
            return;
          }
          handleFirestoreError(err, OperationType.LIST, COLLECTIONS.AREA_STATS);
        }
      );
      return () => unsubscribe();
    } else {
      getDocs(colRef).then((snapshot) => {
        const data = snapshot.docs.map(doc => doc.data() as AreaStat);
        setStats(data.sort((a, b) => b.count - a.count));
        setLoading(false);
      }).catch(err => {
        setLoading(false);
        if (isTransientFirestoreError(err)) {
          console.warn("Area stats read deferred (offline/network):", err);
          return;
        }
        handleFirestoreError(err, OperationType.GET, COLLECTIONS.AREA_STATS);
      });
    }
  }, [realtime, enabled]);

  return { stats, loading };
}
