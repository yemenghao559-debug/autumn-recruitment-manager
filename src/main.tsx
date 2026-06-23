import { StrictMode } from "react";
import { createRoot } from "react-dom/client";
import { BrowserRouter, Route, Routes } from "react-router-dom";
import { AppDataProvider } from "./context/AppDataContext";
import { Layout } from "./components/Layout";
import { DashboardPage } from "./pages/DashboardPage";
import { JobsPage } from "./pages/JobsPage";
import { JobDetailPage } from "./pages/JobDetailPage";
import { JobPrepPage } from "./pages/JobPrepPage";
import { SchedulesPage } from "./pages/SchedulesPage";
import { SettingsPage } from "./pages/SettingsPage";
import { GeneralPrepPage } from "./pages/GeneralPrepPage";
import { MaterialsPage } from "./pages/MaterialsPage";
import { ResumesPage } from "./pages/ResumesPage";
import { NotFoundPage } from "./pages/NotFoundPage";
import "./index.css";

createRoot(document.getElementById("root")!).render(
  <StrictMode>
    <BrowserRouter>
      <AppDataProvider>
        <Routes>
          <Route element={<Layout />}>
            <Route path="/" element={<DashboardPage />} />
            <Route path="/jobs" element={<JobsPage />} />
            <Route path="/jobs/:jobId" element={<JobDetailPage />} />
            <Route path="/jobs/:jobId/prep" element={<JobPrepPage />} />
            <Route path="/schedules" element={<SchedulesPage />} />
            <Route path="/general-prep" element={<GeneralPrepPage />} />
            <Route path="/materials" element={<MaterialsPage />} />
            <Route path="/resumes" element={<ResumesPage />} />
            <Route path="/settings" element={<SettingsPage />} />
            <Route path="*" element={<NotFoundPage />} />
          </Route>
        </Routes>
      </AppDataProvider>
    </BrowserRouter>
  </StrictMode>,
);
