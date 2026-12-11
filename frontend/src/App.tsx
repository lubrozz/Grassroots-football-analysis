import { useState } from "react";
import StartPage from "./pages/StartPage";
import "./App.css";
import ProcessingView from "./components/ProcessingView";
import AnalyseMomentsPage from "./pages/AnalyseMomentsPage";
import type { MomentInput } from "./types";

type View = "start" | "timestamps" | "processing" | "watch";

export default function App() {
  const [view, setView] = useState<View>("start");
  const [moments, setMoments] = useState<MomentInput[]>([]);

  function handleStart(selected: MomentInput[]) {
    setMoments(selected);
    setView("processing");
  }

  if (view === "timestamps") {
    return (
      <Placeholder title="Analyse timestamps" onBack={() => setView("start")} />
    );
  }
  if (view === "processing") {
    return (
      <ProcessingView
        momentCount={moments.length}
        progress={null}
        remainingSeconds={null}
      />
    );
  }
  if (view === "watch") {
    return <Placeholder title="Watch video" onBack={() => setView("start")} />;
  }

  return (
    <StartPage
      onAnalyseTimestamps={() => setView("timestamps")}
      onWatchVideo={() => setView("watch")}
    />
  );
}

// temp until real pages are implemented
function Placeholder({ title, onBack }: { title: string; onBack: () => void }) {
  return (
    <main className="placeholder">
      <h1>{title}</h1>
      <p>
        {" "}
        This page is not yet implemented. Please go back to the start page.
      </p>
      <button type="button" onClick={onBack}>
        Back
      </button>
    </main>
  );
}
