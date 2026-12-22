import { StrictMode } from "react";
import { createRoot } from "react-dom/client";
import { App } from "./ui/App";
import { appliquerRecettes } from "./ui/recettes";
import "./ui/carnet.css";

appliquerRecettes();
createRoot(document.getElementById("racine")!).render(
  <StrictMode>
    <App />
  </StrictMode>,
);
