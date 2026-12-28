import StartPage from "./pages/StartPage";
import "./App.css";
import ProcessingView from "./components/ProcessingView";
import AnalyseMomentsPage from "./pages/AnalyseMomentsPage";
import MomentListPage from "./pages/MomentListPage";
import type { MomentInput, MomentSnapshot } from "./types";
import { useCallback, useState } from "react";
import { startAnalysis } from "./api";
import ClipPage from "./pages/ClipPage";
import SquadPage from "./pages/SquadPage";
import WatchVideoPage from "./pages/WatchVideoPage";

type View =
  | "start"
  | "timestamps"
  | "processing"
  | "moments"
  | "clip"
  | "watch"
  | "squad";

export default function App() {
  const [view, setView] = useState<View>("start");
  const [moments, setMoments] = useState<MomentInput[]>([]);
  const [jobId, setJobId] = useState<string | null>(null);
  const [selectedMoment, setSelectedMoment] = useState<MomentSnapshot | null>(
    null,
  );

  async function handleStart(selected: MomentInput[]) {
    const job = await startAnalysis(selected);
    setMoments(selected);
    setJobId(job.id);
    setView("processing");
  }

  // useCallback keeps the same function between renders, so ProcessingView's
  // effect does not run again just because App re-rendered
  const handleDone = useCallback(() => setView("moments"), []);

  if (view === "timestamps") {
    return (
      <AnalyseMomentsPage
        onStart={handleStart}
        onBack={() => setView("start")}
      />
    );
  }
  if (view === "processing" && jobId !== null) {
    return (
      <ProcessingView
        jobId={jobId}
        momentCount={moments.length}
        onDone={handleDone}
        onBack={() => setView("timestamps")}
      />
    );
  }
  if (view === "moments") {
    return (
      <MomentListPage
        onSelect={(snapshot) => {
          setSelectedMoment(snapshot);
          setView("clip");
        }}
        onAnalyseMore={() => setView("timestamps")}
        onBack={() => setView("start")}
      />
    );
  }
  if (view === "clip" && selectedMoment !== null) {
    return (
      <ClipPage snapshot={selectedMoment} onBack={() => setView("moments")} />
    );
  }
  if (view === "squad") {
    return <SquadPage onBack={() => setView("start")} />;
  }
  if (view === "watch") {
    return (
      <WatchVideoPage onStart={handleStart} onBack={() => setView("start")} />
    );
  }

  return (
    <StartPage
      onAnalyseTimestamps={() => setView("timestamps")}
      onWatchVideo={() => setView("watch")}
      onViewMoments={() => setView("moments")}
      onEditSquad={() => setView("squad")}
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
