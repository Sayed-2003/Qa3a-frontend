import { StrictMode } from "react";
import { createRoot } from "react-dom/client";
import Feedback from "./components/Feedback";
import "@fontsource/ibm-plex-sans-arabic/arabic-600.css";
import "./index.css";
import "./styles/campus.css";
import "./styles/auth.css";
import "./styles/workspace.css";
import "./styles/directory.css";
import "./styles/product.css"
import "./styles/rooms.css"
import "./styles/teaching.css"
import "./styles/meet.css"
import './styles/admin.css'
import App from "./App.jsx";
import { BrowserRouter } from "react-router";

createRoot(document.getElementById("root")).render(
  <StrictMode>
    <BrowserRouter>
      <App />
      <Feedback />
    </BrowserRouter>
  </StrictMode>,
);
