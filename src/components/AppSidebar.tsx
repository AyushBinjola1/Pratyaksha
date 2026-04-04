import { useState } from "react";
import { useLocation, Link } from "react-router-dom";
import { motion, AnimatePresence } from "framer-motion";
import {
  Layers, GitBranch, BarChart3, Scale, Clock, FileText,
  Shield, ChevronLeft, ChevronRight, Wifi, WifiOff, Users,
  Eye, UserCircle, ScrollText, Fingerprint, FolderOpen, Gauge,
  Lock, Info
} from "lucide-react";
import { SecurityBadge } from "./SecurityBadge";
import { useClient } from "@/contexts/ClientContext";
import { useAuth } from "@/contexts/AuthContext";
import logo from "@/assets/logo.png";

const STATE_ORDER = ["CREATED", "INGESTING", "ANALYZING", "REVIEW_READY", "EXPORT_READY"] as const;

function getNavGate(_path: string, _caseState: string): { locked: boolean; reason?: string } {
  return { locked: false };
}

const navSections = [
  {
    label: "COMMAND",
    items: [
      { title: "Chamber Overview", path: "/chamber", icon: Users, phase: "CH" },
      { title: "Case Folder", path: "/case-folder", icon: FolderOpen, phase: "CF" },
      { title: "About Us", path: "/about", icon: Info, phase: "AB" },
    ],
  },
  {
    label: "TRIPLE-HELIX PROTOCOL",
    items: [
      { title: "Somatic Ingestion", path: "/ingestion", icon: Layers, phase: "01" },
      { title: "MSG Vault", path: "/msg-vault", icon: GitBranch, phase: "02" },
      { title: "Epistemic Analysis", path: "/analysis", icon: BarChart3, phase: "03" },
    ],
  },
  {
    label: "ENGINES",
    items: [
      { title: "Robustness Engine", path: "/robustness", icon: Shield, phase: "CR" },
      { title: "Temporal Engine", path: "/timeline", icon: Clock, phase: "TU" },
      { title: "Shadow Graph", path: "/shadow-graph", icon: Fingerprint, phase: "SG" },
    ],
  },
  {
    label: "OUTPUT",
    items: [
      { title: "Insight Dashboard", path: "/insights", icon: Gauge, phase: "ID" },
      { title: "Lawyer Dashboard", path: "/dashboard", icon: Scale, phase: "LD" },
      { title: "Evidence Export", path: "/export", icon: FileText, phase: "EX" },
      { title: "Audit Trail", path: "/audit", icon: ScrollText, phase: "AT" },
    ],
  },
];

export function AppSidebar() {
  const [collapsed, setCollapsed] = useState(false);
  const [lowBandwidth, setLowBandwidth] = useState(false);
  const location = useLocation();
  const { activeClient, viewMode, setViewMode, caseState } = useClient();
  const { signOut, user } = useAuth();

  const visibleSections = viewMode === "survivor"
    ? [{ label: "PROTOCOL", items: navSections[1].items.filter((i) => i.path === "/ingestion") }]
    : navSections;

  const stateIdx = STATE_ORDER.indexOf(caseState);

  return (
    <motion.aside
      className="relative flex h-screen flex-col border-r border-border bg-sidebar scrollbar-thin overflow-y-auto"
      animate={{ width: collapsed ? 64 : 260 }}
      transition={{ duration: 0.2 }}
    >
      {/* Logo */}
      <div className="flex items-center gap-3 border-b border-border p-3">
        <img src={logo} alt="Pratyaksha-Net" className="h-10 w-10 rounded object-cover" />
        <AnimatePresence>
          {!collapsed && (
            <motion.div initial={{ opacity: 0 }} animate={{ opacity: 1 }} exit={{ opacity: 0 }} className="min-w-0">
              <div className="text-sm font-semibold text-foreground truncate">PRATYAKSHA-NET</div>
              <div className="font-mono text-[9px] text-muted-foreground">RESONANT EVIDENCE LEDGER</div>
            </motion.div>
          )}
        </AnimatePresence>
      </div>

      {/* Active client + state indicator */}
      {!collapsed && activeClient && (
        <div className="border-b border-border px-3 py-2">
          <div className="font-mono text-[9px] text-muted-foreground mb-1">ACTIVE VAULT</div>
          <div className="text-xs font-medium text-primary truncate">{activeClient.name}</div>
          {activeClient.case_ref && (
            <div className="font-mono text-[9px] text-muted-foreground">REF: {activeClient.case_ref}</div>
          )}
          <div className="mt-1.5 flex items-center gap-1.5">
            {STATE_ORDER.map((s, i) => (
              <div
                key={s}
                className={`h-1.5 flex-1 rounded-full transition-colors ${
                  i <= stateIdx
                    ? i === stateIdx
                      ? "bg-primary animate-pulse"
                      : "bg-primary/60"
                    : "bg-border"
                }`}
                title={s}
              />
            ))}
          </div>
          <div className="font-mono text-[8px] text-primary mt-0.5">{caseState.replace("_", " ")}</div>
        </div>
      )}

      {/* Security badges */}
      {!collapsed && (
        <div className="flex flex-wrap gap-1 border-b border-border p-2">
          <SecurityBadge type="encryption" compact />
          <SecurityBadge type="merkle" compact />
          <SecurityBadge type="zkp" compact />
        </div>
      )}

      {/* Mode toggle */}
      {!collapsed && (
        <div className="border-b border-border p-2">
          <div className="flex rounded-lg border border-border overflow-hidden">
            <button
              onClick={() => setViewMode("lawyer")}
              className={`flex-1 flex items-center justify-center gap-1 py-1.5 text-[10px] font-medium transition-colors ${
                viewMode === "lawyer" ? "bg-primary text-primary-foreground" : "text-muted-foreground hover:text-foreground"
              }`}
            >
              <Scale className="h-3 w-3" />
              Lawyer
            </button>
            <button
              onClick={() => setViewMode("survivor")}
              className={`flex-1 flex items-center justify-center gap-1 py-1.5 text-[10px] font-medium transition-colors ${
                viewMode === "survivor" ? "bg-primary text-primary-foreground" : "text-muted-foreground hover:text-foreground"
              }`}
            >
              <UserCircle className="h-3 w-3" />
              Subject
            </button>
          </div>
        </div>
      )}

      {/* Navigation */}
      <nav className="flex-1 p-2 space-y-4">
        {visibleSections.map((section) => (
          <div key={section.label}>
            {!collapsed && (
              <div className="mb-1.5 px-2 font-mono text-[9px] tracking-widest text-muted-foreground">
                {section.label}
              </div>
            )}
            <div className="space-y-0.5">
              {section.items.map((item) => {
                const active = location.pathname === item.path;
                const gate = getNavGate(item.path, caseState);
                return gate.locked ? (
                  <div
                    key={item.path}
                    className="flex items-center gap-2.5 rounded-md px-2.5 py-2 text-sm text-muted-foreground/40 cursor-not-allowed"
                    title={gate.reason}
                  >
                    <Lock className="h-3.5 w-3.5" />
                    {!collapsed && (
                      <>
                        <span className="flex-1 truncate">{item.title}</span>
                        <span className="font-mono text-[9px]">{item.phase}</span>
                      </>
                    )}
                  </div>
                ) : (
                  <Link
                    key={item.path}
                    to={item.path}
                    className={`flex items-center gap-2.5 rounded-md px-2.5 py-2 text-sm transition-colors ${
                      active
                        ? "bg-primary/10 text-primary glow-teal"
                        : "text-sidebar-foreground hover:bg-sidebar-accent hover:text-sidebar-accent-foreground"
                    }`}
                  >
                    <div className="relative">
                      <item.icon className="h-4 w-4" />
                      {active && (
                        <motion.div
                          className="absolute -inset-1 rounded-full border border-primary/30"
                          animate={{ scale: [1, 1.3, 1], opacity: [0.5, 0, 0.5] }}
                          transition={{ duration: 2, repeat: Infinity }}
                        />
                      )}
                    </div>
                    {!collapsed && (
                      <>
                        <span className="flex-1 truncate">{item.title}</span>
                        <span className="font-mono text-[9px] text-muted-foreground">{item.phase}</span>
                      </>
                    )}
                  </Link>
                );
              })}
            </div>
          </div>
        ))}
      </nav>

      {/* Low bandwidth toggle */}
      <div className="border-t border-border p-2 space-y-1">
        <button
          onClick={() => setLowBandwidth(!lowBandwidth)}
          className="flex w-full items-center gap-2 rounded-md px-2.5 py-2 text-xs text-muted-foreground hover:bg-sidebar-accent transition-colors"
        >
          {lowBandwidth ? <WifiOff className="h-3.5 w-3.5 text-evidence-warning" /> : <Wifi className="h-3.5 w-3.5" />}
          {!collapsed && <span>{lowBandwidth ? "Low Bandwidth ON" : "Low Bandwidth Mode"}</span>}
        </button>
        <button
          onClick={signOut}
          className="flex w-full items-center gap-2 rounded-md px-2.5 py-2 text-xs text-muted-foreground hover:bg-sidebar-accent transition-colors"
        >
          <Eye className="h-3.5 w-3.5" />
          {!collapsed && <span>Sign Out</span>}
        </button>
      </div>

      <button
        onClick={() => setCollapsed(!collapsed)}
        className="absolute -right-3 top-20 flex h-6 w-6 items-center justify-center rounded-full border border-border bg-card text-muted-foreground hover:text-foreground transition-colors"
      >
        {collapsed ? <ChevronRight className="h-3 w-3" /> : <ChevronLeft className="h-3 w-3" />}
      </button>
    </motion.aside>
  );
}
