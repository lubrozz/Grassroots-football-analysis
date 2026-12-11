import { useState } from "react";
import StartPage from "./pages/StartPage";
import "./App.css";

type View = "start" | "timestamps" | "watch";

export default function App() {
  const [view, setView] = useState<View>("start");

  if (view === "timestamps") {
    return (
      <Placeholder title="Analyse timestamps" onBack={() => setView("start")} />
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
