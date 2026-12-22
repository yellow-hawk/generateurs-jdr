import { StrictMode } from "react";
import { createRoot } from "react-dom/client";
import { App } from "./ui/App";
import { Garde } from "./ui/composants/Garde";
import { appliquerRecettes } from "./ui/recettes";
import "./ui/carnet.css";

appliquerRecettes();
createRoot(document.getElementById("racine")!).render(
  <StrictMode>
    <Garde cle={0} vue="joueurs" quoi="page" sortie={<button type="button" onClick={() => location.reload()}>Rouvrir le carnet</button>}>
      <App />
    </Garde>
  </StrictMode>,
);
