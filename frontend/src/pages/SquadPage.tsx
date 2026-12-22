import { useEffect, useRef, useState, type SubmitEvent } from "react";
import { getSquad, saveSquad } from "../api";
import type { SquadPlayer } from "../types";
import styles from "./SquadPage.module.css";

interface SquadPageProps {
  onBack: () => void;
}

/** Shirt number first, players without a number last, then by name. */
function bySquadOrder(a: SquadPlayer, b: SquadPlayer): number {
  const numberA = a.number ?? Infinity;
  const numberB = b.number ?? Infinity;
  return numberA !== numberB ? numberA - numberB : a.name.localeCompare(b.name);
}

/** The coach enters the team's players once; moments can then use their names. */
export default function SquadPage({ onBack }: SquadPageProps) {
  const [players, setPlayers] = useState<SquadPlayer[] | null>(null); // null = loading
  const [loadError, setLoadError] = useState<string | null>(null);
  const [saveError, setSaveError] = useState<string | null>(null);
  const [name, setName] = useState("");
  const [number, setNumber] = useState("");
  const [formError, setFormError] = useState<string | null>(null);
  const saveQueue = useRef<Promise<void>>(Promise.resolve()); // Saves in order

  useEffect(() => {
    getSquad()
      .then((squad) => setPlayers(squad.players))
      .catch((err: unknown) =>
        setLoadError(err instanceof Error ? err.message : String(err)),
      );
  }, []);

  /** Shows the new list right away and saves it in the background. */
  function changePlayers(next: SquadPlayer[]) {
    setPlayers(next);
    saveQueue.current = saveQueue.current.then(async () => {
      try {
        await saveSquad({ players: next });
        setSaveError(null);
      } catch (err) {
        setSaveError(err instanceof Error ? err.message : String(err));
      }
    });
  }

  function handleAdd(event: SubmitEvent<HTMLFormElement>) {
    event.preventDefault(); // A form submit would otherwise reload the page
    if (!players) return;

    const trimmedName = name.trim();
    const shirt = number.trim() === "" ? null : Number(number);
    if (!trimmedName) {
      setFormError("Enter a name.");
      return;
    }
    if (
      shirt !== null &&
      (!Number.isInteger(shirt) || shirt < 0 || shirt > 99)
    ) {
      setFormError("The shirt number must be a whole number from 0 to 99.");
      return;
    }

    const player = {
      id: crypto.randomUUID(),
      name: trimmedName,
      number: shirt,
    };
    changePlayers([...players, player].sort(bySquadOrder));
    setName("");
    setNumber("");
    setFormError(null);
  }

  function handleRemove(id: string) {
    if (players) changePlayers(players.filter((player) => player.id !== id));
  }

  return (
    <main>
      <section className="panel">
        <div className={styles.header}>
          <button type="button" onClick={onBack}>
            ← Start
          </button>
          <h1>Squad</h1>
        </div>
        <p className={styles.intro}>
          Add the team&apos;s players once. In each moment you can then give the
          detected players their names.
        </p>

        {loadError && <p className={styles.error}>{loadError}</p>}
        {!loadError && players === null && <p>Loading squad...</p>}

        {players && (
          <>
            <form className={styles.form} onSubmit={handleAdd}>
              <input
                aria-label="Shirt number (optional)"
                placeholder="No."
                inputMode="numeric"
                value={number}
                onChange={(event) => setNumber(event.target.value)}
              />
              <input
                aria-label="Name"
                placeholder="Name"
                value={name}
                onChange={(event) => setName(event.target.value)}
              />
              <button type="submit">Add</button>
            </form>
            {formError && <p className={styles.error}>{formError}</p>}

            {players.length === 0 ? (
              <p className={styles.empty}>No players added yet</p>
            ) : (
              <ul className={styles.list}>
                {players.map((player) => (
                  <li key={player.id}>
                    <span className={styles.number}>
                      {player.number ?? "–"}
                    </span>
                    <span className={styles.name}>{player.name}</span>
                    <button
                      type="button"
                      aria-label={`Remove ${player.name}`}
                      onClick={() => handleRemove(player.id)}
                    >
                      ✕
                    </button>
                  </li>
                ))}
              </ul>
            )}
            {saveError && (
              <p className={styles.error}>
                Could not save the squad: {saveError}
              </p>
            )}
          </>
        )}
      </section>
    </main>
  );
}
