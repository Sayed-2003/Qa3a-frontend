import { StrictMode } from "react";
import { createRoot } from "react-dom/client";
import { Toaster } from "react-hot-toast";
import "@fontsource/ibm-plex-sans-arabic/arabic-600.css";
import "./index.css";
import "./styles/campus.css";
import "./styles/auth.css";
import "./styles/workspace.css";
import "./styles/directory.css";
import App from "./App.jsx";
import { BrowserRouter } from "react-router";

createRoot(document.getElementById("root")).render(
  <StrictMode>
    <BrowserRouter>
      <App />
      <Toaster
        position="top-right"
        toastOptions={{
          duration: 4000,
          style: {
            borderRadius: "12px",
            background: "var(--surface)",
            color: "var(--text)",
            border: "1px solid var(--border)",
            boxShadow: "var(--shadow)",
            fontSize: "14px",
            fontWeight: 500,
          },
          success: { duration: 3000 },
          error: { duration: 5000 },
        }}
      />
    </BrowserRouter>
  </StrictMode>,
);
