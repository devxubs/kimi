import { createRoot } from "react-dom/client";
import App from "./App";
import { initMotion } from "./lib/motion";
import "./styles.css";

// Lenis must be the first subscriber on the shared ticker, so motion starts before React mounts.
initMotion();
createRoot(document.getElementById("root")!).render(<App />);
