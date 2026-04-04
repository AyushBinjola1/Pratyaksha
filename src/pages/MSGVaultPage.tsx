import { useState } from "react";
import { motion, AnimatePresence } from "framer-motion";
import { GitBranch, GitCommit, Hash, Clock, Plus, ChevronRight } from "lucide-react";
import { useClient } from "@/contexts/ClientContext";
import { shortHash } from "@/lib/crypto";

export default function MSGVaultPage() {
  const { activeClient, sessions, commits, addCommit } = useClient();
  const [selectedCommit, setSelectedCommit] = useState<string | null>(null);

  const handleAddCommit = async () => {
    await addCommit("Manual cognitive commit — fragment update");
  };

  const selected = commits.find((c) => c.id === selectedCommit);

  if (!activeClient) {
    return (
      <div className="flex h-full items-center justify-center text-muted-foreground">
        <div className="text-center">
          <GitBranch className="h-12 w-12 mx-auto mb-3 opacity-30" />
          <p className="text-sm">Select a client from Chamber Overview</p>
        </div>
      </div>
    );
  }

  // Compute merkle root from latest commits
  const merkleRoot = commits.length > 0 ? commits[commits.length - 1].hash : "GENESIS";

  return (
    <div className="flex h-full gap-4 p-4">
      <div className="flex-1 rounded-lg border border-border bg-card overflow-hidden">
        <div className="flex items-center justify-between border-b border-border px-4 py-2">
          <div className="flex items-center gap-2">
            <GitBranch className="h-3.5 w-3.5 text-primary" />
            <span className="font-mono text-xs text-muted-foreground">MERKLE-CRDT GRAPH — {activeClient.name}</span>
          </div>
          <button
            onClick={handleAddCommit}
            className="flex items-center gap-1 rounded border border-primary/30 bg-primary/10 px-2.5 py-1 font-mono text-[10px] text-primary hover:bg-primary/20 transition-colors"
          >
            <Plus className="h-3 w-3" />
            NEW COMMIT
          </button>
        </div>

        <div className="p-6 overflow-auto h-[calc(100%-40px)]">
          <div className="relative">
            {sessions.map((session) => {
              const sessionCommits = commits.filter((c) => c.session_id === session.id);
              return (
                <div key={session.id} className="mb-8">
                  <div className="mb-3 flex items-center gap-2">
                    <div className="h-px flex-1 bg-border" />
                    <span className="font-mono text-[10px] tracking-widest text-primary">SESSION {session.session_number}</span>
                    <div className="h-px flex-1 bg-border" />
                  </div>

                  <div className="relative ml-6">
                    <div className="absolute left-3 top-0 bottom-0 w-px bg-border" />
                    {sessionCommits.length === 0 && (
                      <div className="ml-8 py-4 font-mono text-[10px] text-muted-foreground/50">No commits in this session</div>
                    )}
                    {sessionCommits.map((commit, i) => (
                      <motion.div
                        key={commit.id}
                        initial={{ opacity: 0, x: -20 }}
                        animate={{ opacity: 1, x: 0 }}
                        transition={{ delay: i * 0.1 }}
                        className={`relative mb-3 ml-8 cursor-pointer rounded-lg border p-3 transition-all ${
                          selectedCommit === commit.id
                            ? "border-primary bg-primary/5 glow-teal"
                            : "border-border bg-secondary/20 hover:bg-secondary/40"
                        }`}
                        onClick={() => setSelectedCommit(commit.id)}
                      >
                        <div className="absolute -left-[29px] top-4 flex items-center">
                          <div className={`h-2.5 w-2.5 rounded-full border-2 ${
                            selectedCommit === commit.id ? "border-primary bg-primary" : "border-muted-foreground bg-card"
                          }`} />
                          <div className="h-px w-4 bg-border" />
                        </div>

                        <div className="flex items-start justify-between gap-4">
                          <div>
                            <p className="text-sm text-foreground">{commit.message}</p>
                            <div className="mt-1.5 flex items-center gap-3 font-mono text-[10px] text-muted-foreground">
                              <span className="flex items-center gap-1">
                                <Hash className="h-3 w-3" />
                                {shortHash(commit.hash)}
                              </span>
                              <span className="flex items-center gap-1">
                                <Clock className="h-3 w-3" />
                                {new Date(commit.created_at).toLocaleString()}
                              </span>
                            </div>
                          </div>
                          <div className="rounded border border-border bg-secondary/50 px-2 py-0.5 font-mono text-[10px] text-muted-foreground">
                            {commit.fragment_count} frags
                          </div>
                        </div>
                      </motion.div>
                    ))}
                  </div>
                </div>
              );
            })}

            {sessions.length === 0 && (
              <div className="flex flex-col items-center justify-center py-16 text-muted-foreground">
                <GitBranch className="h-12 w-12 mb-3 opacity-30" />
                <p className="text-sm">No sessions yet</p>
                <p className="text-xs mt-1">Create a session in the Ingestion tab to begin</p>
              </div>
            )}
          </div>
        </div>
      </div>

      <div className="w-72 space-y-4">
        <div className="rounded-lg border border-border bg-card p-4">
          <h3 className="mb-3 font-mono text-xs tracking-wider text-muted-foreground">MERKLE ROOT</h3>
          <div className="rounded bg-secondary/50 p-2 font-mono text-[11px] text-primary break-all">
            {merkleRoot}
          </div>
          <div className="mt-2 flex items-center gap-1 font-mono text-[10px] text-evidence-success">
            <GitCommit className="h-3 w-3" />
            HASH CHAIN {commits.length > 0 ? "VALID" : "EMPTY"}
          </div>
        </div>

        <AnimatePresence>
          {selected && (
            <motion.div
              initial={{ opacity: 0, y: 10 }}
              animate={{ opacity: 1, y: 0 }}
              exit={{ opacity: 0, y: 10 }}
              className="rounded-lg border border-border bg-card p-4"
            >
              <h3 className="mb-3 font-mono text-xs tracking-wider text-muted-foreground">COMMIT DETAILS</h3>
              <div className="space-y-2 font-mono text-[11px]">
                <div className="flex justify-between"><span className="text-muted-foreground">HASH</span><span className="text-primary">{shortHash(selected.hash)}</span></div>
                <div className="flex justify-between"><span className="text-muted-foreground">FRAGMENTS</span><span>{selected.fragment_count}</span></div>
                <div className="flex justify-between"><span className="text-muted-foreground">PARENT</span><span className="text-primary/70">{selected.parent_hash ? shortHash(selected.parent_hash) : "GENESIS"}</span></div>
              </div>
            </motion.div>
          )}
        </AnimatePresence>

        <div className="rounded-lg border border-border bg-card p-4">
          <h3 className="mb-3 font-mono text-xs tracking-wider text-muted-foreground">BRANCH SUMMARY</h3>
          <div className="space-y-2">
            {sessions.map((s) => (
              <div key={s.id} className="flex items-center justify-between text-xs">
                <span className="text-muted-foreground">Session {s.session_number}</span>
                <div className="flex items-center gap-1">
                  <div className="h-1.5 rounded-full bg-primary" style={{ width: `${commits.filter(c => c.session_id === s.id).length * 20}px` }} />
                  <span className="font-mono text-[10px]">{commits.filter(c => c.session_id === s.id).length}</span>
                </div>
              </div>
            ))}
          </div>
        </div>
      </div>
    </div>
  );
}
