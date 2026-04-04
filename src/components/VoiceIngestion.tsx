import { useState, useRef, useCallback, useEffect } from "react";
import { motion } from "framer-motion";
import { Mic, MicOff, Loader2, CheckCircle, X, MapPin, Sparkles, Waves } from "lucide-react";
import type { EnvironmentAnchor } from "@/components/EnvironmentTemplate";
import { supabase } from "@/integrations/supabase/client";
import {
  extractFragmentsLocally,
  fingerprintVoiceFragment,
  mergeVoiceFragments,
  type VoiceExtractedFragment,
} from "@/lib/voiceExtraction";

interface ProposedFragment extends VoiceExtractedFragment {
  id: string;
  accepted: boolean;
}

interface ExtractSensoryResponse {
  fragments?: VoiceExtractedFragment[];
  summary?: string;
  error?: string;
}

interface SpeechRecognitionAlternativeLike {
  transcript: string;
}

interface SpeechRecognitionResultLike {
  isFinal: boolean;
  0: SpeechRecognitionAlternativeLike;
}

interface SpeechRecognitionEventLike {
  resultIndex: number;
  results: ArrayLike<SpeechRecognitionResultLike>;
}

interface SpeechRecognitionErrorEventLike {
  error: string;
}

interface SpeechRecognitionLike {
  continuous: boolean;
  interimResults: boolean;
  lang: string;
  onresult: ((event: SpeechRecognitionEventLike) => void) | null;
  onerror: ((event: SpeechRecognitionErrorEventLike) => void) | null;
  onend: (() => void) | null;
  start: () => void;
  stop: () => void;
  abort?: () => void;
}

interface SpeechRecognitionWindow extends Window {
  SpeechRecognition?: new () => SpeechRecognitionLike;
  webkitSpeechRecognition?: new () => SpeechRecognitionLike;
}

interface Props {
  environmentPreset?: string;
  environmentAnchors?: EnvironmentAnchor[];
  onAcceptFragments: (fragments: ProposedFragment[]) => void | Promise<void>;
  onPreviewFragmentsChange?: (fragments: VoiceExtractedFragment[]) => void;
  onClose: () => void;
}

const typeStyles: Record<string, { color: string; backgroundColor: string }> = {
  sound: { color: "hsl(205 88% 74%)", backgroundColor: "hsl(205 88% 74% / 0.12)" },
  smell: { color: "hsl(155 68% 66%)", backgroundColor: "hsl(155 68% 66% / 0.12)" },
  haptic: { color: "hsl(42 96% 64%)", backgroundColor: "hsl(42 96% 64% / 0.12)" },
  visual: { color: "hsl(264 82% 78%)", backgroundColor: "hsl(264 82% 78% / 0.12)" },
  actor: { color: "hsl(0 84% 69%)", backgroundColor: "hsl(0 84% 69% / 0.12)" },
};

function toProposedFragment(fragment: VoiceExtractedFragment, accepted = true): ProposedFragment {
  return {
    ...fragment,
    id: crypto.randomUUID(),
    accepted,
  };
}

function getSpeechRecognitionConstructor() {
  const speechWindow = window as SpeechRecognitionWindow;
  return speechWindow.SpeechRecognition || speechWindow.webkitSpeechRecognition;
}

function normalizeError(error: unknown) {
  if (error instanceof Error) return error.message;
  if (typeof error === "object" && error !== null) {
    if ("message" in error && typeof error.message === "string") {
      return error.message;
    }
    if ("details" in error && typeof error.details === "string") {
      return error.details;
    }
    if ("error" in error && typeof error.error === "string") {
      return error.error;
    }
    try {
      return JSON.stringify(error);
    } catch {
      return String(error);
    }
  }

  return String(error);
}

function getRecordingErrorMessage(error: string) {
  switch (error) {
    case "not-allowed":
    case "service-not-allowed":
      return "Microphone access was blocked. Allow microphone permission in the browser, or paste the testimony into the transcript box.";
    case "audio-capture":
      return "No microphone was detected. Connect a microphone, then try again, or paste the testimony manually.";
    case "network":
      return "Speech transcription lost its network connection. Try recording again, or paste the testimony manually.";
    case "no-speech":
      return "No speech was detected. Try again closer to the microphone, or paste the testimony manually.";
    case "aborted":
      return "Recording was interrupted before transcription completed. Try again, or continue by pasting the testimony manually.";
    default:
      return `Recognition error: ${error}`;
  }
}

function getBackendNotice(message: string) {
  if (
    message.includes("status 401") ||
    message.includes("status 404") ||
    message.includes("status 429") ||
    message.includes("non-2xx")
  ) {
    return "Cloud refinement is unavailable right now, so the app is staying on local 3D mapping. You can still place and save the extracted fragments.";
  }

  if (message.includes("timed out")) {
    return "Cloud refinement timed out, so the app is staying on local 3D mapping. You can still place and save the extracted fragments.";
  }

  return "Cloud refinement is unavailable right now, so the app is staying on local 3D mapping. You can still place and save the extracted fragments.";
}

export default function VoiceIngestion({
  environmentPreset,
  environmentAnchors = [],
  onAcceptFragments,
  onPreviewFragmentsChange,
  onClose,
}: Props) {
  const [isRecording, setIsRecording] = useState(false);
  const [transcript, setTranscript] = useState("");
  const [extracting, setExtracting] = useState(false);
  const [aiRefining, setAiRefining] = useState(false);
  const [proposed, setProposed] = useState<ProposedFragment[]>([]);
  const [summary, setSummary] = useState("");
  const [error, setError] = useState("");
  const [backendNotice, setBackendNotice] = useState("");
  const [confirming, setConfirming] = useState(false);
  const recognitionRef = useRef<SpeechRecognitionLike | null>(null);
  const transcriptBufferRef = useRef("");
  const manualStopRef = useRef(false);
  const lastExtractedTranscriptRef = useRef("");

  useEffect(() => {
    onPreviewFragmentsChange?.(
      proposed
        .filter((fragment) => fragment.accepted)
        .map(({ accepted: _accepted, id: _id, ...fragment }) => fragment)
    );

    return () => {
      onPreviewFragmentsChange?.([]);
    };
  }, [onPreviewFragmentsChange, proposed]);

  useEffect(() => {
    return () => {
      recognitionRef.current?.abort?.();
      recognitionRef.current = null;
    };
  }, []);

  const invokeSupabaseEdgeFunction = useCallback(
    async (functionName: string, payload: Record<string, unknown>): Promise<ExtractSensoryResponse> => {
      const baseUrl = import.meta.env.VITE_SUPABASE_URL?.replace(/\/$/, "");
      const anonKey = import.meta.env.VITE_SUPABASE_ANON_KEY || import.meta.env.VITE_SUPABASE_PUBLISHABLE_KEY;
      if (!baseUrl || !anonKey) {
        throw new Error("Supabase function configuration is missing.");
      }

      const {
        data: { session },
      } = await supabase.auth.getSession();

      const response = await fetch(`${baseUrl}/functions/v1/${functionName}`, {
        method: "POST",
        headers: {
          Authorization: `Bearer ${session?.access_token || anonKey}`,
          apikey: anonKey,
          "Content-Type": "application/json",
        },
        body: JSON.stringify(payload),
      });

      const rawText = await response.text();
      let data: ExtractSensoryResponse | null = null;

      try {
        data = rawText ? (JSON.parse(rawText) as ExtractSensoryResponse) : null;
      } catch {
        data = rawText ? { error: rawText } : null;
      }

      if (!response.ok) {
        const detail = data?.error || rawText || response.statusText || "Unknown error";
        throw new Error(`Edge function ${functionName} failed with status ${response.status}: ${detail}`);
      }

      return data || {};
    },
    []
  );

  const refineWithBackendAI = useCallback(
    async (text: string, localFragments: VoiceExtractedFragment[]) => {
      setAiRefining(true);
      setError("");
      setBackendNotice("");

      try {
        const invocation = invokeSupabaseEdgeFunction("extract-sensory", {
          transcript: text,
          environmentPreset,
          environmentAnchors,
        });

        const result = await Promise.race<Awaited<typeof invocation>>([
          invocation,
          new Promise<never>((_, reject) => {
            window.setTimeout(() => reject(new Error("Backend refinement timed out")), 12000);
          }),
        ]);

        const { data, error: invocationError } = result;
        if (invocationError) throw invocationError;
        if (data?.error) throw new Error(data.error);

        const aiFragments = ((data?.fragments || []) as VoiceExtractedFragment[]).map((fragment) => ({
          ...fragment,
          source: "ai" as const,
        }));

        const acceptedMap = new Map(
          proposed.map((fragment) => [fingerprintVoiceFragment(fragment), fragment.accepted])
        );

        const merged = mergeVoiceFragments(localFragments, aiFragments);
        setProposed(
          merged.map((fragment) => ({
            ...fragment,
            id: crypto.randomUUID(),
            accepted: acceptedMap.get(fingerprintVoiceFragment(fragment)) ?? true,
          }))
        );
        setSummary(data?.summary || summary);
      } catch (err) {
        console.error("Backend refinement error:", err);

        const message = normalizeError(err);
        setBackendNotice(getBackendNotice(message));
      } finally {
        setAiRefining(false);
      }
    },
    [environmentAnchors, environmentPreset, invokeSupabaseEdgeFunction, proposed, summary]
  );

  const extractFragments = useCallback(
    async (inputTranscript?: string) => {
      const text = (inputTranscript ?? transcript).trim();
      if (!text) return;

      setExtracting(true);
      setError("");
      setBackendNotice("");

      await new Promise((resolve) => window.setTimeout(resolve, 60));

      const localResult = extractFragmentsLocally(text, environmentPreset, environmentAnchors);
      setProposed(localResult.fragments.map((fragment) => toProposedFragment(fragment)));
      setSummary(localResult.summary);
      setExtracting(false);

      void refineWithBackendAI(text, localResult.fragments);
    },
    [environmentAnchors, environmentPreset, refineWithBackendAI, transcript]
  );

  const extractIfNeeded = useCallback(
    (inputTranscript?: string) => {
      const text = (inputTranscript ?? transcript).trim();
      if (!text) return;

      const key = text.toLowerCase();
      if (lastExtractedTranscriptRef.current === key) return;

      lastExtractedTranscriptRef.current = key;
      void extractFragments(text);
    },
    [extractFragments, transcript]
  );

  const startRecording = useCallback(async () => {
    setError("");
    const SpeechRecognition = getSpeechRecognitionConstructor();
    if (!SpeechRecognition) {
      setError("Microphone transcription is not supported in this browser. Please use Chrome or paste the testimony into the transcript box.");
      return;
    }

    if (!window.isSecureContext) {
      setError("Microphone recording requires a secure context (https or localhost). Please open the app securely, or paste the testimony manually.");
      return;
    }

    if (navigator.mediaDevices?.getUserMedia) {
      try {
        const stream = await navigator.mediaDevices.getUserMedia({ audio: true });
        stream.getTracks().forEach((track) => track.stop());
      } catch (err) {
        const message = err instanceof DOMException ? getRecordingErrorMessage(err.name.toLowerCase()) : normalizeError(err);
        setError(message);
        return;
      }
    }

    const recognition = new SpeechRecognition();
    recognition.continuous = true;
    recognition.interimResults = true;
    recognition.lang = "en-US";
    transcriptBufferRef.current = "";
    manualStopRef.current = false;

    let finalTranscript = "";
    recognition.onresult = (event: SpeechRecognitionEventLike) => {
      let interim = "";
      for (let i = event.resultIndex; i < event.results.length; i++) {
        if (event.results[i].isFinal) {
          finalTranscript += `${event.results[i][0].transcript} `;
        } else {
          interim += event.results[i][0].transcript;
        }
      }

      const composed = `${finalTranscript}${interim}`.trim();
      transcriptBufferRef.current = composed;
      setTranscript(composed);
    };

    recognition.onerror = (event: SpeechRecognitionErrorEventLike) => {
      if (event.error === "aborted" && manualStopRef.current) return;
      console.error("Speech recognition error:", event.error);
      setError(getRecordingErrorMessage(event.error));
      setIsRecording(false);
    };

    recognition.onend = () => {
      setIsRecording(false);
      recognitionRef.current = null;
      const finalText = transcriptBufferRef.current || finalTranscript.trim();
      setTranscript(finalText);
      extractIfNeeded(finalText);
      manualStopRef.current = false;
    };

    recognitionRef.current = recognition;

    try {
      recognition.start();
      setIsRecording(true);
    } catch (err) {
      console.error("Speech recognition start error:", err);
      recognitionRef.current = null;
      setError(`Unable to start recording: ${normalizeError(err)}`);
    }
  }, [extractIfNeeded]);

  const stopRecording = useCallback(() => {
    manualStopRef.current = true;
    try {
      recognitionRef.current?.stop();
    } catch (err) {
      console.error("Speech recognition stop error:", err);
      setError(`Unable to stop recording cleanly: ${normalizeError(err)}`);
    }
    setIsRecording(false);

    const currentTranscript = (transcriptBufferRef.current || transcript).trim();
    if (currentTranscript) {
      window.setTimeout(() => extractIfNeeded(currentTranscript), 120);
    }
  }, [extractIfNeeded, transcript]);

  const toggleFragment = (index: number) => {
    setProposed((prev) => prev.map((fragment, i) => (i === index ? { ...fragment, accepted: !fragment.accepted } : fragment)));
  };

  const handleConfirm = async () => {
    const accepted = proposed.filter((fragment) => fragment.accepted);
    if (accepted.length === 0) return;

    setConfirming(true);
    setError("");

    try {
      await onAcceptFragments(accepted);
      onClose();
    } catch {
      setError("Fragments were extracted, but saving them to the active session failed. Please try again.");
    } finally {
      setConfirming(false);
    }
  };

  return (
    <motion.div
      initial={{ opacity: 0 }}
      animate={{ opacity: 1 }}
      exit={{ opacity: 0 }}
      className="fixed inset-0 z-50 flex items-center justify-center bg-background/80 backdrop-blur-sm"
    >
      <motion.div
        initial={{ scale: 0.95, y: 20 }}
        animate={{ scale: 1, y: 0 }}
        className="max-h-[85vh] w-full max-w-xl overflow-auto rounded-xl border border-border bg-card p-6 shadow-2xl"
      >
        <div className="mb-4 flex items-center justify-between">
          <div>
            <h2 className="text-lg font-semibold">Voice-to-Somatic Mapping</h2>
            <p className="text-xs text-muted-foreground">
              Record or paste testimony. The system maps it locally first, previews it on the 3D scene, then refines it in the background.
            </p>
          </div>
          <button onClick={onClose} className="text-muted-foreground hover:text-foreground">
            <X className="h-4 w-4" />
          </button>
        </div>

        <div className="mb-4 grid gap-2 rounded-xl border border-border bg-secondary/20 p-3 text-[11px] text-muted-foreground md:grid-cols-3">
          <div className="rounded-lg border border-border bg-background/50 p-2">
            <span className="font-mono text-[9px] text-primary">STEP 1</span>
            <p className="mt-1">Record testimony or edit the transcript manually.</p>
          </div>
          <div className="rounded-lg border border-border bg-background/50 p-2">
            <span className="font-mono text-[9px] text-primary">STEP 2</span>
            <p className="mt-1">Local extraction proposes fragments instantly and previews them on the 3D field.</p>
          </div>
          <div className="rounded-lg border border-border bg-background/50 p-2">
            <span className="font-mono text-[9px] text-primary">STEP 3</span>
            <p className="mt-1">Review, accept, and seal only the fragments that fit the testimony.</p>
          </div>
        </div>

        <div className="mb-4 flex flex-col items-center gap-3">
          <button
            onClick={() => {
              if (isRecording) {
                stopRecording();
              } else {
                void startRecording();
              }
            }}
            className={`flex h-16 w-16 items-center justify-center rounded-full border-2 transition-all ${
              isRecording ? "border-destructive bg-destructive/10 animate-pulse" : "border-primary bg-primary/10 hover:bg-primary/20"
            }`}
          >
            {isRecording ? <MicOff className="h-6 w-6 text-destructive" /> : <Mic className="h-6 w-6 text-primary" />}
          </button>
          <span className="font-mono text-[10px] text-muted-foreground">
            {isRecording ? "RECORDING - stop to auto-map testimony" : "Tap to record testimony"}
          </span>
        </div>

        <div className="mb-4">
          <label className="mb-1 block font-mono text-[10px] text-muted-foreground">TRANSCRIPT</label>
          <textarea
            value={transcript}
            onChange={(e) => setTranscript(e.target.value)}
            placeholder="Speak or paste the testimony here. When you stop recording, the first mapping will run automatically."
            className="h-28 w-full resize-none rounded border border-border bg-secondary/20 px-3 py-2 text-xs text-foreground focus:border-primary focus:outline-none"
          />
          <button
            onClick={() => void extractFragments()}
            disabled={extracting || !transcript.trim()}
            className="mt-2 flex w-full items-center justify-center gap-2 rounded bg-primary py-2 text-sm font-medium text-primary-foreground hover:bg-primary/90 disabled:opacity-50"
          >
            {extracting ? (
              <>
                <Loader2 className="h-4 w-4 animate-spin" /> Building instant 3D preview...
              </>
            ) : (
              "Extract & Preview in 3D"
            )}
          </button>
        </div>

        {(extracting || aiRefining) && (
          <div className="mb-3 rounded border border-primary/20 bg-primary/5 px-3 py-2 text-xs text-primary">
            <div className="flex items-center gap-2">
              {extracting ? <Loader2 className="h-3.5 w-3.5 animate-spin" /> : <Sparkles className="h-3.5 w-3.5" />}
              <span>
                {extracting
                  ? "Local parsing is mapping fragments onto the scene."
                  : "Background refinement is checking the transcript against the backend extraction model."}
              </span>
            </div>
          </div>
        )}

        {error && (
          <div className="mb-3 rounded border border-destructive/30 bg-destructive/5 px-3 py-2 text-xs text-destructive">
            {error}
          </div>
        )}

        {!error && backendNotice && (
          <div className="mb-3 rounded border border-primary/20 bg-primary/5 px-3 py-2 text-xs text-primary">
            {backendNotice}
          </div>
        )}

        {summary && (
          <div className="mb-3 rounded border border-primary/20 bg-primary/5 px-3 py-2">
            <span className="font-mono text-[9px] text-primary">VOICE MAPPING SUMMARY</span>
            <p className="mt-1 text-xs text-muted-foreground">{summary}</p>
            <p className="mt-2 text-[11px] font-medium text-foreground">
              End result: {proposed.filter((fragment) => fragment.accepted).length || proposed.length} fragment{(proposed.filter((fragment) => fragment.accepted).length || proposed.length) === 1 ? "" : "s"} ready for placement in the active session.
            </p>
          </div>
        )}

        {proposed.length > 0 && (
          <div className="mb-4 space-y-2">
            <div className="flex items-center justify-between">
              <span className="font-mono text-[10px] text-muted-foreground">
                PROPOSED FRAGMENTS ({proposed.filter((fragment) => fragment.accepted).length}/{proposed.length} accepted)
              </span>
            </div>
            {proposed.map((fragment, index) => (
              <div
                key={fragment.id}
                onClick={() => toggleFragment(index)}
                className={`cursor-pointer rounded border px-3 py-2 transition-all ${
                  fragment.accepted ? "border-primary/30 bg-card" : "border-border bg-secondary/10 opacity-50"
                }`}
              >
                <div className="flex items-center gap-3">
                  <div className={`flex h-6 w-6 items-center justify-center rounded-full ${fragment.accepted ? "bg-primary/20" : "bg-secondary/30"}`}>
                    {fragment.accepted ? <CheckCircle className="h-3.5 w-3.5 text-primary" /> : <X className="h-3 w-3 text-muted-foreground" />}
                  </div>
                  <div className="min-w-0 flex-1">
                    <div className="flex items-center gap-2">
                      <span className="rounded-full px-2 py-0.5 text-[9px] font-mono" style={typeStyles[fragment.type] || {}}>
                        {fragment.type.toUpperCase()}
                      </span>
                      <span className="truncate text-xs font-medium">{fragment.label}</span>
                      {fragment.source === "local" ? (
                        <span className="rounded-full border border-border px-2 py-0.5 text-[9px] font-mono text-muted-foreground">LOCAL</span>
                      ) : (
                        <span className="rounded-full border border-primary/20 bg-primary/5 px-2 py-0.5 text-[9px] font-mono text-primary">REFINED</span>
                      )}
                    </div>
                    <div className="mt-0.5 flex items-center gap-2">
                      <MapPin className="h-2.5 w-2.5 text-muted-foreground" />
                      <span className="text-[9px] text-muted-foreground">{fragment.spatialHint}</span>
                      <span className="text-[9px] text-muted-foreground">- Conf: {fragment.confidence.toFixed(2)}</span>
                      {fragment.temporalAnchor && <span className="text-[9px] text-primary/70">- {fragment.temporalAnchor}</span>}
                    </div>
                  </div>
                </div>
              </div>
            ))}
          </div>
        )}

        {proposed.length > 0 && (
          <div className="flex gap-2">
            <button onClick={onClose} className="flex-1 rounded border border-border py-2 text-sm text-muted-foreground hover:bg-secondary/50">
              Cancel
            </button>
            <button
              onClick={() => void handleConfirm()}
              disabled={confirming || proposed.filter((fragment) => fragment.accepted).length === 0}
              className="flex-1 rounded bg-primary py-2 text-sm font-medium text-primary-foreground hover:bg-primary/90 disabled:opacity-50"
            >
              {confirming ? "Saving fragments..." : `Place ${proposed.filter((fragment) => fragment.accepted).length} Fragments on Grid`}
            </button>
          </div>
        )}

        <div className="mt-4 rounded-xl border border-border bg-secondary/20 p-3 text-[11px] text-muted-foreground">
          <div className="flex items-center gap-2 text-foreground">
            <Waves className="h-3.5 w-3.5 text-primary" />
            <span className="font-medium">How the recorded testimony appears on the scene</span>
          </div>
          <p className="mt-2 leading-6">
            Accepted fragments are previewed on the active 3D environment as provisional sensory nodes. They stay editable until you confirm them, at which point they are written into the active session and become part of the case signal.
          </p>
        </div>
      </motion.div>
    </motion.div>
  );
}
