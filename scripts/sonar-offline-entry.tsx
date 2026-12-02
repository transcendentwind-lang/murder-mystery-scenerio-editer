import React from "react";
import { createRoot } from "react-dom/client";
import SonarStandalonePage from "../src/app/sonar/page";

const mount = () => {
  const container = document.getElementById("root");
  if (!container) return;
  createRoot(container).render(React.createElement(SonarStandalonePage));
};

if (document.readyState === "loading") {
  document.addEventListener("DOMContentLoaded", mount, { once: true });
} else {
  mount();
}
