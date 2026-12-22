import { useEffect, useState } from "react";
import { getMoments } from "../api";
import MomentCard from "../components/MomentCard";
import type { MomentSnapshot } from "../types";
import styles from "./MomentListPage.module.css";

interface MomentListPageProps {
  onSelect: (snapshot: MomentSnapshot) => void;
  onAnalyseMore: () => void;
  onBack: () => void;
}

export default function MomentListPage({
  onSelect,
  onAnalyseMore,
  onBack,
}: MomentListPageProps) {
  const [moments, setMoments] = useState<MomentSnapshot[] | null>(null); // null = loading
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    getMoments()
      .then(setMoments)
      .catch((err: unknown) =>
        setError(err instanceof Error ? err.message : String(err)),
      );
  }, []);

  return (
    <main>
      <div className={styles.header}>
        <button type="button" onClick={onBack}>
          ← Start
        </button>
        <h1>Analysed moments</h1>
        <button type="button" onClick={onAnalyseMore}>
          Analyse more moments
        </button>
      </div>

      {error && <p className={styles.error}>{error}</p>}
      {!error && moments === null && <p>Loading moments...</p>}
      {moments?.length === 0 && <p>No moments analysed yet.</p>}

      {moments && moments.length > 0 && (
        <div className={styles.grid}>
          {moments.map((snapshot) => (
            <MomentCard
              key={snapshot.frame_index}
              snapshot={snapshot}
              onSelect={() => onSelect(snapshot)}
            />
          ))}
        </div>
      )}
    </main>
  );
}
