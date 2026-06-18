import React, { Suspense } from "react";
import { createRoot } from "react-dom/client";
import "./styles.css";

const App = React.lazy(() => import("./app").then((module) => ({ default: module.App })));

window.addEventListener("unhandledrejection", (event) => {
  const reason = event.reason instanceof Error ? event.reason.message : String(event.reason || "");
  if (reason.includes("[canceled]") || reason.includes("signal is aborted")) {
    event.preventDefault();
  }
});

createRoot(document.getElementById("root")!).render(
  <React.StrictMode>
    <Suspense fallback={<AdminBootScreen />}>
      <App />
    </Suspense>
  </React.StrictMode>
);

function AdminBootScreen() {
  return (
    <main className="admin-boot-screen" aria-label="Moment Admin 正在启动">
      <div className="admin-boot-card">
        <span className="admin-boot-mark" aria-hidden="true" />
        <div>
          <strong>Moment Admin</strong>
          <span>正在加载管理控制台</span>
        </div>
      </div>
    </main>
  );
}
