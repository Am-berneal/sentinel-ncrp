import { Navigate, Route, Routes, useLocation } from "react-router-dom";
import { AnimatePresence } from "framer-motion";
import { useSession } from "./lib/session";
import { OfficerLogin } from "./pages/OfficerLogin";
import { TriageDashboard } from "./pages/TriageDashboard";
import { ComplaintDetail } from "./pages/ComplaintDetail";
import { CaseAnalysisSignOff } from "./pages/CaseAnalysisSignOff";
import { FraudRingGraph } from "./pages/FraudRingGraph";
import { LegalDocumentPreview } from "./pages/LegalDocumentPreview";
import { SystemHealth } from "./pages/SystemHealth";
import { IndicatorSearch } from "./pages/IndicatorSearch";
import { WebsiteEvidenceCapture } from "./pages/WebsiteEvidenceCapture";
import { AdminSettings } from "./pages/AdminSettings";
import { ShiftDailyReports } from "./pages/ShiftDailyReports";
import { AuditLog } from "./pages/AuditLog";
import { AboutTransparency } from "./pages/AboutTransparency";
import { CaseClosure } from "./pages/CaseClosure";
import { JurisdictionFundTrail } from "./pages/JurisdictionFundTrail";

function RequireOfficer({ children }: { children: React.ReactNode }) {
  const { officer } = useSession();
  if (!officer) return <Navigate to="/" replace />;
  return <>{children}</>;
}

export default function App() {
  const location = useLocation();
  return (
    <AnimatePresence mode="wait">
      <Routes location={location} key={location.pathname}>
        <Route path="/" element={<OfficerLogin />} />
        <Route path="/dashboard" element={<RequireOfficer><TriageDashboard /></RequireOfficer>} />
        <Route path="/complaints/:id" element={<RequireOfficer><ComplaintDetail /></RequireOfficer>} />
        <Route path="/case-analysis/:id" element={<RequireOfficer><CaseAnalysisSignOff /></RequireOfficer>} />
        <Route path="/fraud-ring" element={<RequireOfficer><FraudRingGraph /></RequireOfficer>} />
        <Route path="/certificates/:id" element={<RequireOfficer><LegalDocumentPreview /></RequireOfficer>} />
        <Route path="/system-health" element={<RequireOfficer><SystemHealth /></RequireOfficer>} />
        <Route path="/search" element={<RequireOfficer><IndicatorSearch /></RequireOfficer>} />
        <Route path="/evidence-capture/:id" element={<RequireOfficer><WebsiteEvidenceCapture /></RequireOfficer>} />
        <Route path="/admin" element={<RequireOfficer><AdminSettings /></RequireOfficer>} />
        <Route path="/reports" element={<RequireOfficer><ShiftDailyReports /></RequireOfficer>} />
        <Route path="/audit-log" element={<RequireOfficer><AuditLog /></RequireOfficer>} />
        <Route path="/about" element={<RequireOfficer><AboutTransparency /></RequireOfficer>} />
        <Route path="/case-closure/:id" element={<RequireOfficer><CaseClosure /></RequireOfficer>} />
        <Route path="/jurisdiction" element={<RequireOfficer><JurisdictionFundTrail /></RequireOfficer>} />
        <Route path="*" element={<Navigate to="/" replace />} />
      </Routes>
    </AnimatePresence>
  );
}
