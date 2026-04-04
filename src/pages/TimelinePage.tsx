import { useState, useMemo } from "react";
import { motion } from "framer-motion";
import { Clock, Plus, Link2, ArrowRight, Trash2 } from "lucide-react";
import { useClient } from "@/contexts/ClientContext";

interface EventBlock {
  id: string;
  label: string;
  metadata: string;
  connections: string[];
  fragmentIds: string[];
  anchor: string | null;
}

export default function TimelinePage() {
  const { activeClient, fragments, sessions, activeSession } = useClient();
  const [linking, setLinking] = useState<string | null>(null);
  const [customEvents, setCustomEvents] = useState<EventBlock[]>([]);

  // Build events from real fragment temporal anchors
  const anchorEvents = useMemo(() => {
    if (!activeClient) return [];
    const anchorMap = new Map<string, typeof fragments>();
    for (const f of fragments) {
      const anchor = f.temporal_anchor || "Unanchored";
      if (!anchorMap.has(anchor)) anchorMap.set(anchor, []);
      anchorMap.get(anchor)!.push(f);
    }
    return Array.from(anchorMap.entries()).map(([anchor, frags]) => ({
      id: `anchor-${anchor}`,
      label: anchor,
      metadata: `${frags.length} fragment${frags.length !== 1 ? "s" : ""} — Types: ${[...new Set(frags.map(f => f.type))].join(", ")}`,
      connections: [] as string[],
      fragmentIds: frags.map(f => f.id),
      anchor,
    }));
  }, [activeClient, fragments]);

  const allEvents = [...anchorEvents, ...customEvents];

  const addEvent = () => {
    const newEvent: EventBlock = {
      id: crypto.randomUUID(),
      label: `Event ${allEvents.length + 1}`,
      metadata: "Custom event block",
      connections: [],
      fragmentIds: [],
      anchor: null,
    };
    setCustomEvents(prev => [...prev, newEvent]);
  };

  const startLink = (id: string) => {
    if (linking === id) {
      setLinking(null);
    } else if (linking) {
      // Link the source to target
      const inAnchor = anchorEvents.findIndex(e => e.id === linking) >= 0;
      if (!inAnchor) {
        setCustomEvents(prev =>
          prev.map(e => e.id === linking ? { ...e, connections: [...new Set([...e.connections, id])] } : e)
        );
      }
      setLinking(null);
    } else {
      setLinking(id);
    }
  };

  const removeEvent = (id: string) => {
    setCustomEvents(prev =>
      prev.filter(e => e.id !== id).map(e => ({ ...e, connections: e.connections.filter(c => c !== id) }))
    );
  };

  const updateLabel = (id: string, label: string) => {
    setCustomEvents(prev => prev.map(e => e.id === id ? { ...e, label } : e));
  };

  if (!activeClient) {
    return (
      <div className="flex h-full items-center justify-center text-muted-foreground">
        <div className="text-center">
          <Clock className="h-12 w-12 mx-auto mb-3 opacity-30" />
          <p className="text-sm">Select a client from Chamber Overview</p>
        </div>
      </div>
    );
  }

  return (
    <div className="h-full p-4">
      <div className="rounded-lg border border-border bg-card h-full overflow-hidden">
        <div className="flex items-center justify-between border-b border-border px-4 py-2">
          <div className="flex items-center gap-2">
            <Clock className="h-3.5 w-3.5 text-primary" />
            <span className="font-mono text-xs text-muted-foreground">
              TEMPORAL UNCERTAINTY ENGINE — {activeClient.name} — {allEvents.length} BLOCKS
            </span>
          </div>
          <div className="flex items-center gap-2">
            {linking && (
              <span className="font-mono text-[10px] text-[hsl(var(--warning-amber))] animate-pulse">
                SELECT TARGET EVENT TO LINK
              </span>
            )}
            <button
              onClick={addEvent}
              className="flex items-center gap-1 rounded border border-primary/30 bg-primary/10 px-2.5 py-1 font-mono text-[10px] text-primary hover:bg-primary/20 transition-colors"
            >
              <Plus className="h-3 w-3" /> ADD EVENT
            </button>
          </div>
        </div>

        <div className="p-6 overflow-auto h-[calc(100%-36px)]">
          {allEvents.length === 0 ? (
            <div className="flex flex-col items-center justify-center py-16 text-muted-foreground">
              <Clock className="h-12 w-12 mb-3 opacity-30" />
              <p className="text-sm">No temporal events yet</p>
              <p className="text-xs mt-1">Add temporal anchors during ingestion or create manual events</p>
            </div>
          ) : (
            <div className="relative flex flex-col gap-4">
              <div className="absolute left-6 top-0 bottom-0 w-px bg-border" />
              {allEvents.map((event, i) => {
                const isAnchor = event.id.startsWith("anchor-");
                return (
                  <motion.div
                    key={event.id}
                    initial={{ opacity: 0, x: -20 }}
                    animate={{ opacity: 1, x: 0 }}
                    transition={{ delay: i * 0.05 }}
                    className="relative ml-12"
                  >
                    <div className={`absolute -left-[30px] top-4 h-3 w-3 rounded-full border-2 ${
                      isAnchor ? "border-primary bg-primary/30" : "border-muted-foreground bg-card"
                    }`} />

                    <div className={`rounded-lg border p-4 ${
                      linking === event.id ? "border-[hsl(var(--warning-amber))] glow-teal" :
                      isAnchor ? "border-primary/20 bg-primary/5" : "border-border bg-secondary/20"
                    }`}>
                      <div className="flex items-center justify-between mb-2">
                        {isAnchor ? (
                          <span className="text-sm font-medium">{event.label}</span>
                        ) : (
                          <input
                            className="bg-transparent text-sm font-medium outline-none text-foreground"
                            value={event.label}
                            onChange={(e) => updateLabel(event.id, e.target.value)}
                          />
                        )}
                        <div className="flex items-center gap-1">
                          {isAnchor && (
                            <span className="font-mono text-[9px] text-primary bg-primary/10 px-1.5 py-0.5 rounded">
                              {event.fragmentIds.length} FRAGS
                            </span>
                          )}
                          <button
                            onClick={() => startLink(event.id)}
                            className={`rounded p-1 ${linking === event.id ? "text-[hsl(var(--warning-amber))]" : "text-muted-foreground hover:text-foreground"} transition-colors`}
                          >
                            <Link2 className="h-3.5 w-3.5" />
                          </button>
                          {!isAnchor && (
                            <button
                              onClick={() => removeEvent(event.id)}
                              className="rounded p-1 text-muted-foreground hover:text-destructive transition-colors"
                            >
                              <Trash2 className="h-3.5 w-3.5" />
                            </button>
                          )}
                        </div>
                      </div>

                      <p className="text-xs text-muted-foreground mb-2">{event.metadata}</p>

                      {event.connections.length > 0 && (
                        <div className="flex flex-wrap gap-1.5">
                          {event.connections.map(connId => {
                            const target = allEvents.find(e => e.id === connId);
                            return target ? (
                              <div key={connId} className="flex items-center gap-1 rounded bg-primary/10 px-2 py-0.5 font-mono text-[10px] text-primary">
                                <ArrowRight className="h-2.5 w-2.5" /> {target.label}
                              </div>
                            ) : null;
                          })}
                        </div>
                      )}

                      <div className="mt-2 font-mono text-[9px] text-muted-foreground/50">
                        BLOCK-HASH: {event.id.substring(0, 8)}
                      </div>
                    </div>

                    {linking && linking !== event.id && (
                      <button
                        onClick={() => startLink(event.id)}
                        className="absolute inset-0 rounded-lg border-2 border-dashed border-[hsl(var(--warning-amber))]/30 hover:border-[hsl(var(--warning-amber))]/60 transition-colors"
                      />
                    )}
                  </motion.div>
                );
              })}
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
