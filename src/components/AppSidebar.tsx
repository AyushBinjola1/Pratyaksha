import { useState } from "react";
import { useLocation, Link } from "react-router-dom";
import { motion, AnimatePresence } from "framer-motion";
import {
  Eye, Scale, ChevronLeft, ChevronRight, UserCircle,
  FolderOpen, Gauge, FileText, ScrollText, Fingerprint,
  Mic, ShieldCheck, Network, Shield, Clock, Info,
  LogOut, Wifi, WifiOff,
} from "lucide-react";
import { useClient } from "@/contexts/ClientContext";
import { useAuth } from "@/contexts/AuthContext";
import logo from "@/assets/logo.png";

// ── Navigation structure ──────────────────────────────────────────────────────

const navSections = [
  {
    label: "COMMAND",
    id: "command",
    items: [
      { title: "Chamber Overview", path: "/chamber", icon: Eye, phase: "CH" },
      { title: "Case Folder", path: "/case-folder", icon: FolderOpen, phase: "CF" },
      { title: "About", path: "/about", icon: Info, phase: "AB" },
    ],
  },
  {
    label: "TRIPLE-HELIX PROTOCOL",
    id: "protocol",
    workflowSteps: true,
    items: [
      { title: "Somatic Ingestion", path: "/ingestion", icon: Mic, phase: "01", desc: "Capture testimony" },
      { title: "MSG Vault", path: "/msg-vault", icon: ShieldCheck, phase: "02", desc: "Secure commit" },
      { title: "Epistemic Analysis", path: "/analysis", icon: Network, phase: "03", desc: "Analysis engine" },
    ],
  },
  {
    label: "ENGINES",
    id: "engines",
    engineToggles: true,
    items: [
      { title: "Robustness Engine", path: "/robustness", icon: Shield, phase: "CR", defaultOn: true },
      { title: "Temporal Engine", path: "/timeline", icon: Clock, phase: "TU", defaultOn: false },
      { title: "Shadow Graph", path: "/shadow-graph", icon: Fingerprint, phase: "SG", defaultOn: true },
    ],
  },
  {
    label: "OUTPUT",
    id: "output",
    items: [
      { title: "Insight Dashboard", path: "/insights", icon: Gauge, phase: "ID" },
      { title: "Lawyer Dashboard", path: "/dashboard", icon: Scale, phase: "LD" },
      { title: "Evidence Export", path: "/export", icon: FileText, phase: "EX" },
      { title: "Audit Trail", path: "/audit", icon: ScrollText, phase: "AT" },
    ],
  },
];

// ── Engine toggle state ───────────────────────────────────────────────────────

function EngineToggle({
  on,
  onToggle,
}: {
  on: boolean;
  onToggle: () => void;
}) {
  return (
    <button
      onClick={(e) => { e.preventDefault(); e.stopPropagation(); onToggle(); }}
      className="shrink-0 ml-auto"
      aria-label="Toggle engine"
    >
      <div
        className="relative h-4 w-7 rounded-full transition-colors duration-200"
        style={{
          background: on ? "rgba(0,229,192,0.5)" : "rgba(255,255,255,0.1)",
          boxShadow: on ? "0 0 8px rgba(0,229,192,0.3)" : "none",
        }}
      >
        <motion.div
          className="absolute top-0.5 h-3 w-3 rounded-full"
          style={{ background: on ? "#00E5C0" : "rgba(255,255,255,0.3)" }}
          animate={{ left: on ? "14px" : "2px" }}
          transition={{ type: "spring", stiffness: 400, damping: 25 }}
        />
      </div>
    </button>
  );
}

// ── Workflow progress connector ───────────────────────────────────────────────

function WorkflowConnector({
  active,
  completed,
}: {
  active: boolean;
  completed: boolean;
}) {
  return (
    <div className="flex w-full items-center justify-center" style={{ height: 12 }}>
      <div
        className="w-px h-full"
        style={{
          background: completed
            ? "#00E5C0"
            : active
            ? "rgba(0,229,192,0.4)"
            : "rgba(255,255,255,0.1)",
          boxShadow: completed ? "0 0 4px rgba(0,229,192,0.4)" : "none",
        }}
      />
    </div>
  );
}

// ── Main sidebar component ────────────────────────────────────────────────────

export function AppSidebar() {
  const [collapsed, setCollapsed] = useState(false);
  const [hovered, setHovered] = useState(false);
  const [engineStates, setEngineStates] = useState<Record<string, boolean>>({
    CR: true,
    TU: false,
    SG: true,
  });
  const [lowBandwidth, setLowBandwidth] = useState(false);

  const location = useLocation();
  const { activeClient, viewMode, setViewMode, caseState } = useClient();
  const { signOut, user } = useAuth();

  const isExpanded = !collapsed || hovered;
  const sidebarWidth = isExpanded ? 240 : 64;

  const visibleSections =
    viewMode === "survivor"
      ? [
          {
            ...navSections[1],
            items: navSections[1].items.filter((i) => i.path === "/ingestion"),
          },
        ]
      : navSections;

  // Determine current protocol step index
  const protocolPaths = ["/ingestion", "/msg-vault", "/analysis"];
  const currentProtocolIdx = protocolPaths.indexOf(location.pathname);

  const toggleEngine = (phase: string) => {
    setEngineStates((prev) => ({ ...prev, [phase]: !prev[phase] }));
  };

  return (
    <motion.aside
      className="relative flex h-screen flex-col glass-nav scrollbar-thin overflow-y-auto overflow-x-hidden shrink-0"
      animate={{ width: sidebarWidth }}
      transition={{ duration: 0.2, ease: [0.16, 1, 0.3, 1] }}
      onMouseEnter={() => collapsed && setHovered(true)}
      onMouseLeave={() => setHovered(false)}
      style={{ zIndex: 30 }}
    >
      {/* ── Logo ── */}
      <div
        className="flex items-center gap-3 py-4 px-3 shrink-0"
        style={{ borderBottom: "1px solid var(--border-subtle)" }}
      >
        <img
          src={logo}
          alt="Pratyaksha-Net"
          className="h-9 w-9 rounded-lg object-cover shrink-0"
          style={{ boxShadow: "0 0 12px rgba(0,229,192,0.2)" }}
        />
        <AnimatePresence>
          {isExpanded && (
            <motion.div
              initial={{ opacity: 0, width: 0 }}
              animate={{ opacity: 1, width: "auto" }}
              exit={{ opacity: 0, width: 0 }}
              transition={{ duration: 0.18 }}
              className="overflow-hidden min-w-0"
            >
              <div
                className="font-display font-bold text-sm truncate"
                style={{ color: "#E6EDF3", letterSpacing: "-0.02em" }}
              >
                PRATYAKSHA-NET
              </div>
              <div className="label-overhead truncate" style={{ fontSize: 9 }}>
                RESONANT EVIDENCE LEDGER
              </div>
            </motion.div>
          )}
        </AnimatePresence>
      </div>

      {/* ── Active case pill ── */}
      {isExpanded && activeClient && (
        <div
          className="px-3 py-2.5 shrink-0"
          style={{ borderBottom: "1px solid var(--border-subtle)" }}
        >
          <div className="label-overhead mb-1.5" style={{ fontSize: 9 }}>ACTIVE VAULT</div>
          <div
            className="rounded-lg px-3 py-2"
            style={{ background: "rgba(0,229,192,0.05)", border: "1px solid rgba(0,229,192,0.15)" }}
          >
            <div className="font-display font-semibold text-xs text-p-accent truncate">
              {activeClient.name}
            </div>
            {activeClient.case_ref && (
              <div className="font-mono text-[9px] text-muted-foreground mt-0.5">
                {activeClient.case_ref}
              </div>
            )}
            <div className="flex items-center gap-1 mt-1.5 font-mono text-[8px] text-muted-foreground uppercase">
              <div
                className="h-1 w-1 rounded-full"
                style={{ background: "#00E5C0", boxShadow: "0 0 4px #00E5C0" }}
              />
              {caseState.replace(/_/g, " ")}
            </div>
          </div>
        </div>
      )}

      {/* ── View mode toggle ── */}
      {isExpanded && (
        <div
          className="px-3 py-2.5 shrink-0"
          style={{ borderBottom: "1px solid var(--border-subtle)" }}
        >
          <div className="flex rounded-lg overflow-hidden" style={{ border: "1px solid rgba(255,255,255,0.07)" }}>
            {(["lawyer", "survivor"] as const).map((mode) => {
              const active = viewMode === mode;
              return (
                <button
                  key={mode}
                  onClick={() => setViewMode(mode)}
                  className="flex-1 flex items-center justify-center gap-1.5 py-1.5 text-[10px] font-medium transition-all duration-150"
                  style={{
                    background: active ? "#00E5C0" : "transparent",
                    color: active ? "#0B0F14" : "rgba(139,152,165,0.7)",
                  }}
                >
                  {mode === "lawyer" ? (
                    <Scale className="h-2.5 w-2.5" />
                  ) : (
                    <UserCircle className="h-2.5 w-2.5" />
                  )}
                  {mode === "lawyer" ? "Lawyer" : "Subject"}
                </button>
              );
            })}
          </div>
        </div>
      )}

      {/* ── Navigation ── */}
      <nav className="flex-1 py-2 px-2 space-y-4 overflow-y-auto scrollbar-thin">
        {visibleSections.map((section) => (
          <div key={section.id}>
            {/* Section label */}
            {isExpanded && (
              <div
                className="label-overhead px-2 mb-1.5"
                style={{ fontSize: 9, color: "rgba(0,229,192,0.5)" }}
              >
                {section.label}
              </div>
            )}

            {/* Protocol steps with connector lines */}
            {section.workflowSteps ? (
              <div className="relative">
                {/* Vertical connector track */}
                {isExpanded && (
                  <div
                    className="absolute left-[23px] top-4 bottom-4 w-px"
                    style={{ background: "rgba(255,255,255,0.07)" }}
                  />
                )}

                {section.items.map((item, idx) => {
                  const active = location.pathname === item.path;
                  const stepDone = idx < currentProtocolIdx;
                  const stepCurrent = idx === currentProtocolIdx;

                  return (
                    <div key={item.path}>
                      <Link
                        to={item.path}
                        className={`flex items-center gap-2.5 rounded-lg px-2.5 py-2 text-sm transition-all duration-150 relative ${
                          active ? "nav-active" : "hover:bg-white/[0.03] text-sidebar-foreground"
                        }`}
                      >
                        {/* Workflow dot */}
                        <div className="relative shrink-0 z-10">
                          <div
                            className="h-7 w-7 rounded-full flex items-center justify-center"
                            style={{
                              background: stepDone
                                ? "rgba(0,229,192,0.15)"
                                : stepCurrent
                                ? "rgba(0,229,192,0.1)"
                                : "rgba(255,255,255,0.04)",
                              border: `1px solid ${
                                stepDone || active
                                  ? "rgba(0,229,192,0.4)"
                                  : "rgba(255,255,255,0.08)"
                              }`,
                            }}
                          >
                            <item.icon
                              className="h-3.5 w-3.5"
                              style={{
                                color: stepDone || active ? "#00E5C0" : "rgba(139,152,165,0.7)",
                              }}
                            />
                          </div>
                          {stepCurrent && (
                            <motion.div
                              className="absolute -inset-1 rounded-full border"
                              style={{ borderColor: "rgba(0,229,192,0.4)" }}
                              animate={{ scale: [1, 1.4, 1], opacity: [0.6, 0, 0.6] }}
                              transition={{ duration: 1.8, repeat: Infinity }}
                            />
                          )}
                        </div>

                        {isExpanded && (
                          <div className="min-w-0 flex-1">
                            <div className="flex items-center gap-2">
                              <span className="truncate text-[13px] font-medium">{item.title}</span>
                              <span
                                className="font-mono text-[9px] shrink-0"
                                style={{ color: active ? "#00E5C0" : "rgba(139,152,165,0.5)" }}
                              >
                                {item.phase}
                              </span>
                            </div>
                            {"desc" in item && (
                              <div className="text-[10px] text-muted-foreground truncate opacity-70">
                                {(item as any).desc}
                              </div>
                            )}
                          </div>
                        )}
                      </Link>
                    </div>
                  );
                })}
              </div>
            ) : section.engineToggles ? (
              <div className="space-y-0.5">
                {section.items.map((item) => {
                  const active = location.pathname === item.path;
                  const engineOn = engineStates[item.phase];

                  return (
                    <Link
                      key={item.path}
                      to={item.path}
                      className={`flex items-center gap-2.5 rounded-lg px-2.5 py-2 text-sm transition-all duration-150 ${
                        active ? "nav-active" : "hover:bg-white/[0.03] text-sidebar-foreground"
                      }`}
                    >
                      <div
                        className="h-7 w-7 rounded-full flex items-center justify-center shrink-0"
                        style={{
                          background: engineOn ? "rgba(0,229,192,0.08)" : "rgba(255,255,255,0.03)",
                          border: `1px solid ${engineOn ? "rgba(0,229,192,0.25)" : "rgba(255,255,255,0.07)"}`,
                        }}
                      >
                        <item.icon
                          className="h-3.5 w-3.5"
                          style={{ color: engineOn ? "#00E5C0" : "rgba(139,152,165,0.5)" }}
                        />
                      </div>

                      {isExpanded && (
                        <>
                          <span className="flex-1 truncate text-[13px] font-medium">{item.title}</span>
                          <EngineToggle
                            on={engineOn}
                            onToggle={() => toggleEngine(item.phase)}
                          />
                        </>
                      )}
                    </Link>
                  );
                })}
              </div>
            ) : (
              <div className="space-y-0.5">
                {section.items.map((item) => {
                  const active = location.pathname === item.path;
                  return (
                    <Link
                      key={item.path}
                      to={item.path}
                      className={`flex items-center gap-2.5 rounded-lg px-2.5 py-2 text-sm transition-all duration-150 ${
                        active ? "nav-active" : "hover:bg-white/[0.03] text-sidebar-foreground"
                      }`}
                    >
                      <div
                        className="h-7 w-7 rounded-full flex items-center justify-center shrink-0"
                        style={{
                          background: active ? "rgba(0,229,192,0.1)" : "rgba(255,255,255,0.03)",
                          border: `1px solid ${active ? "rgba(0,229,192,0.3)" : "rgba(255,255,255,0.07)"}`,
                        }}
                      >
                        <item.icon
                          className="h-3.5 w-3.5"
                          style={{ color: active ? "#00E5C0" : "rgba(139,152,165,0.7)" }}
                        />
                      </div>
                      {isExpanded && (
                        <>
                          <span className="flex-1 truncate text-[13px] font-medium">{item.title}</span>
                          <span
                            className="font-mono text-[9px] shrink-0"
                            style={{ color: active ? "#00E5C0" : "rgba(139,152,165,0.4)" }}
                          >
                            {item.phase}
                          </span>
                        </>
                      )}
                    </Link>
                  );
                })}
              </div>
            )}
          </div>
        ))}
      </nav>

      {/* ── Footer ── */}
      <div
        className="shrink-0 py-2 px-2 space-y-1"
        style={{ borderTop: "1px solid var(--border-subtle)" }}
      >
        <button
          onClick={() => setLowBandwidth(!lowBandwidth)}
          className="flex w-full items-center gap-2 rounded-lg px-2.5 py-2 text-xs text-muted-foreground hover:bg-white/[0.03] transition-colors"
        >
          {lowBandwidth ? (
            <WifiOff className="h-3.5 w-3.5 shrink-0 text-evidence-warning" />
          ) : (
            <Wifi className="h-3.5 w-3.5 shrink-0" />
          )}
          {isExpanded && (
            <span>{lowBandwidth ? "Low Bandwidth ON" : "Low Bandwidth"}</span>
          )}
        </button>
        <button
          onClick={signOut}
          className="flex w-full items-center gap-2 rounded-lg px-2.5 py-2 text-xs text-muted-foreground hover:bg-white/[0.03] transition-colors"
        >
          <LogOut className="h-3.5 w-3.5 shrink-0" />
          {isExpanded && <span>Sign Out</span>}
        </button>
      </div>

      {/* ── Collapse toggle ── */}
      <button
        onClick={() => { setCollapsed(!collapsed); setHovered(false); }}
        className="absolute -right-3 top-20 flex h-6 w-6 items-center justify-center rounded-full transition-colors"
        style={{
          background: "#121821",
          border: "1px solid rgba(255,255,255,0.1)",
          color: "rgba(139,152,165,0.7)",
        }}
      >
        {collapsed ? (
          <ChevronRight className="h-3 w-3" />
        ) : (
          <ChevronLeft className="h-3 w-3" />
        )}
      </button>
    </motion.aside>
  );
}
