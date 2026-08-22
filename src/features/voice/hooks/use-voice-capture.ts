"use client";

import { useCallback, useEffect, useRef, useState } from "react";
import { useThemeStore } from "@/features/settings/store/theme-store";
import {
  createVoiceQueueId,
  enqueueOfflineVoiceDraft,
  toMemoryCreateInput,
} from "@/features/voice/offline-queue";
import type { VoiceCaptureStatus, VoiceDraft } from "@/features/voice/types";

interface RecognitionAlternative {
  confidence: number;
  transcript: string;
}

interface RecognitionResult {
  readonly isFinal: boolean;
  readonly length: number;
  [index: number]: RecognitionAlternative;
}

interface RecognitionResultList {
  readonly length: number;
  [index: number]: RecognitionResult;
}

interface RecognitionEvent {
  readonly resultIndex: number;
  readonly results: RecognitionResultList;
}

interface RecognitionErrorEvent {
  readonly error: string;
}

interface BrowserSpeechRecognition {
  continuous: boolean;
  interimResults: boolean;
  lang: string;
  onend: (() => void) | null;
  onerror: ((event: RecognitionErrorEvent) => void) | null;
  onresult: ((event: RecognitionEvent) => void) | null;
  start: () => void;
  stop: () => void;
}

type SpeechRecognitionConstructor = new () => BrowserSpeechRecognition;

type SpeechWindow = Window & {
  SpeechRecognition?: SpeechRecognitionConstructor;
  webkitSpeechRecognition?: SpeechRecognitionConstructor;
};

type AudioWindow = Window & {
  AudioContext?: typeof AudioContext;
  webkitAudioContext?: typeof AudioContext;
};

const initialLevels = [0.22, 0.34, 0.46, 0.28, 0.5, 0.32, 0.42, 0.25, 0.38, 0.2];

const preferredAudioConstraints: MediaTrackConstraints = {
  autoGainControl: true,
  echoCancellation: true,
  noiseSuppression: true,
};

const preferredRecorderTypes = [
  "audio/webm;codecs=opus",
  "audio/webm",
  "audio/mp4",
];

interface ProcessMemoryResponse {
  data?: {
    emotionTags?: string[];
    mood?: string;
    refinedTranscript?: string;
    summary?: string;
    tags?: string[];
    title?: string;
  };
}

const supportedMoods = [
  "calm",
  "joyful",
  "grateful",
  "hopeful",
  "reflective",
  "nostalgic",
  "sad",
  "anxious",
  "angry",
  "neutral",
] as const;

function isSupportedMood(mood: string | undefined): mood is VoiceDraft["mood"] {
  return supportedMoods.some((supportedMood) => supportedMood === mood);
}

function readErrorName(error: unknown) {
  if (
    typeof error === "object" &&
    error !== null &&
    "name" in error &&
    typeof error.name === "string"
  ) {
    return error.name;
  }

  return "";
}

function isStandaloneApp() {
  const standaloneNavigator = navigator as Navigator & { standalone?: boolean };
  return (
    window.matchMedia?.("(display-mode: standalone)").matches === true ||
    standaloneNavigator.standalone === true
  );
}

async function readMicrophonePermissionState() {
  if (!navigator.permissions?.query) {
    return undefined;
  }

  try {
    const permission = await navigator.permissions.query({
      name: "microphone",
    } as PermissionDescriptor);
    return permission.state;
  } catch {
    return undefined;
  }
}

async function readLocationPermissionState() {
  if (!navigator.permissions?.query) {
    return undefined;
  }

  try {
    const permission = await navigator.permissions.query({
      name: "geolocation",
    } as PermissionDescriptor);
    return permission.state;
  } catch {
    return undefined;
  }
}

function locationErrorMessage(
  error: GeolocationPositionError,
  permissionState?: PermissionState,
) {
  if (error.code === error.PERMISSION_DENIED) {
    if (permissionState === "denied") {
      return isStandaloneApp()
        ? "Location is blocked. Allow it for MemoraVoice in your phone Settings, then reopen the app. You can also keep this memory without a place."
        : "Location is blocked. Allow it in this site's browser settings, then try again.";
    }

    return "Location was not allowed. Tap Add location again and choose Allow, or save without a place.";
  }

  if (error.code === error.POSITION_UNAVAILABLE) {
    return "Your phone could not find a location. Turn on Location Services or save this memory without a place.";
  }

  if (error.code === error.TIMEOUT) {
    return "Finding your location took too long. Move somewhere with a clearer signal or try again.";
  }

  return "Location was not added. Your memory can still be saved privately.";
}

function microphoneErrorMessage(
  error: unknown,
  permissionState?: PermissionState,
) {
  switch (readErrorName(error)) {
    case "NotAllowedError":
    case "PermissionDeniedError":
      if (permissionState === "denied") {
        return isStandaloneApp()
          ? "Microphone permission is blocked. Open your phone Settings, allow Microphone for MemoraVoice, then reopen the app. On Android, you can also allow it for this site in Chrome first."
          : "Microphone permission is blocked. Open this site's browser settings, allow Microphone, then try again.";
      }

      if (permissionState === "granted") {
        return "Browser permission is allowed, but your phone is blocking the microphone. Turn on system Microphone access in Quick Settings or Privacy settings, then try again.";
      }

      if (isStandaloneApp()) {
        return "The installed app could not open the microphone. If no permission prompt appears, allow Microphone for MemoraVoice in your phone Settings. On Android, you can also allow this site in Chrome first.";
      }

      return "Microphone access was not allowed. Tap Try again and choose Allow, or enable Microphone in your phone's app settings.";
    case "NotFoundError":
    case "DevicesNotFoundError":
      return "No microphone was found. Connect one or choose an input device in your system settings, then try again.";
    case "NotReadableError":
    case "TrackStartError":
      return "Your microphone could not be opened. Close other apps using it, then try again.";
    case "ConstraintNotSatisfiedError":
    case "OverconstrainedError":
      return "The selected microphone is not compatible with this browser. Choose another input device and try again.";
    case "SecurityError":
      return "Microphone access is blocked on this page. Open the app over HTTPS or localhost, then try again.";
    case "AbortError":
      return "Microphone startup was interrupted. Check its connection, then try again.";
    default:
      return "The browser could not start your microphone. Check the selected input device, then try again.";
  }
}

async function requestMicrophoneStream() {
  const stream = await navigator.mediaDevices.getUserMedia({ audio: true });
  const audioTrack = stream.getAudioTracks?.()[0];

  if (audioTrack?.applyConstraints) {
    try {
      void audioTrack
        .applyConstraints(preferredAudioConstraints)
        .catch(() => undefined);
    } catch {
      return stream;
    }
  }

  return stream;
}

function getRecorderOptions(): MediaRecorderOptions | undefined {
  if (
    typeof MediaRecorder === "undefined" ||
    typeof MediaRecorder.isTypeSupported !== "function"
  ) {
    return undefined;
  }

  const mimeType = preferredRecorderTypes.find((type) => MediaRecorder.isTypeSupported(type));
  return mimeType ? { mimeType } : undefined;
}

function createDraft(
  transcript: string,
  language: string,
  confidence?: number,
  recordedAt = new Date().toISOString(),
): VoiceDraft {
  const cleanedTranscript = transcript.trim();
  const opening = cleanedTranscript.split(/[.!?]/)[0]?.trim();
  const title = opening
    ? opening.split(" ").slice(0, 7).join(" ")
    : "A moment worth remembering";

  return {
    confidence,
    emotionTags: ["reflective"],
    language,
    mood: "reflective",
    processingStatus: "draft",
    rawTranscript: cleanedTranscript,
    recordedAt,
    summary: cleanedTranscript
      ? `A personal reflection about ${title.toLowerCase()}, captured in the moment so its feeling and details can be revisited later.`
      : "Add a few words below and MemoraVoice will shape them into a gentle, meaningful reflection.",
    tags: ["reflection", "today"],
    title,
    transcript: cleanedTranscript,
  };
}

export function useVoiceCapture(queueScope: string, localOnly = false) {
  const preferredLanguage = useThemeStore((state) => state.voiceLanguage);
  const setVoiceLanguagePreference = useThemeStore((state) => state.setVoiceLanguage);
  const reflectionTone = useThemeStore((state) => state.reflectionTone);
  const locationEnabled = useThemeStore((state) => state.locationEnabled);
  const [status, setStatus] = useState<VoiceCaptureStatus>("idle");
  const [language, setActiveLanguage] = useState(preferredLanguage);
  const [elapsedSeconds, setElapsedSeconds] = useState(0);
  const [finalTranscript, setFinalTranscript] = useState("");
  const [interimTranscript, setInterimTranscript] = useState("");
  const [confidence, setConfidence] = useState<number | undefined>(undefined);
  const [levels, setLevels] = useState(initialLevels);
  const [draft, setDraft] = useState<VoiceDraft | undefined>(undefined);
  const [error, setError] = useState<string | undefined>(undefined);
  const [queuedForSync, setQueuedForSync] = useState(false);
  const [speechSupported, setSpeechSupported] = useState(true);
  const recognitionRef = useRef<BrowserSpeechRecognition | null>(null);
  const recorderRef = useRef<MediaRecorder | null>(null);
  const streamRef = useRef<MediaStream | null>(null);
  const chunksRef = useRef<Blob[]>([]);
  const animationFrameRef = useRef<number | undefined>(undefined);
  const audioContextRef = useRef<AudioContext | null>(null);
  const timerRef = useRef<number | undefined>(undefined);
  const transcriptRef = useRef("");
  const confidenceRef = useRef<number | undefined>(undefined);
  const statusRef = useRef<VoiceCaptureStatus>("idle");
  const audioUrlRef = useRef<string | undefined>(undefined);
  const saveRequestIdRef = useRef<string | undefined>(undefined);
  const recordedAtRef = useRef(new Date().toISOString());
  const captureSessionRef = useRef(0);
  const discardRecordingRef = useRef(false);
  const recognitionCanRestartRef = useRef(false);

  const updateStatus = useCallback((nextStatus: VoiceCaptureStatus) => {
    statusRef.current = nextStatus;
    setStatus(nextStatus);
  }, []);

  const setLanguage = useCallback(
    (nextLanguage: string) => {
      setActiveLanguage(nextLanguage);
      setVoiceLanguagePreference(nextLanguage);
    },
    [setVoiceLanguagePreference],
  );

  const stopVisualizer = useCallback(() => {
    if (animationFrameRef.current !== undefined) {
      window.cancelAnimationFrame(animationFrameRef.current);
      animationFrameRef.current = undefined;
    }
    if (timerRef.current !== undefined) {
      window.clearInterval(timerRef.current);
      timerRef.current = undefined;
    }

    const audioContext = audioContextRef.current;
    audioContextRef.current = null;
    if (audioContext) {
      void audioContext.close().catch(() => undefined);
    }
  }, []);

  const releaseStream = useCallback((stream: MediaStream | null) => {
    stream?.getTracks().forEach((track) => track.stop());
    if (streamRef.current === stream) {
      streamRef.current = null;
    }
  }, []);

  const processTranscript = useCallback(
    async (audioUrl?: string) => {
      updateStatus("processing");
      const fallbackDraft = createDraft(
        transcriptRef.current,
        language,
        confidenceRef.current,
        recordedAtRef.current,
      );

      try {
        if (localOnly || !transcriptRef.current.trim() || !navigator.onLine) {
          throw new Error("processing unavailable");
        }

        const [response] = await Promise.all([
          fetch("/api/ai/process", {
            body: JSON.stringify({
              language,
              tone: reflectionTone,
              transcript: transcriptRef.current,
            }),
            headers: { "Content-Type": "application/json" },
            method: "POST",
          }),
          new Promise((resolve) => window.setTimeout(resolve, 850)),
        ]);

        if (!response.ok) {
          throw new Error("processing unavailable");
        }

        const result = (await response.json()) as ProcessMemoryResponse;
        const processed = result.data;
        setDraft({
          ...fallbackDraft,
          audioUrl,
          emotionTags: processed?.emotionTags?.length
            ? processed.emotionTags
            : fallbackDraft.emotionTags,
          mood: isSupportedMood(processed?.mood) ? processed.mood : fallbackDraft.mood,
          processingStatus: "ready",
          summary: processed?.summary || fallbackDraft.summary,
          tags: processed?.tags?.length
            ? processed.tags
            : processed?.emotionTags?.length
              ? processed.emotionTags
              : fallbackDraft.tags,
          title: processed?.title || fallbackDraft.title,
          transcript: processed?.refinedTranscript || fallbackDraft.transcript,
        });
      } catch {
        await new Promise((resolve) => window.setTimeout(resolve, 850));
        setDraft({
          ...fallbackDraft,
          audioUrl,
          processingStatus: transcriptRef.current.trim() ? "failed" : "draft",
        });
        if (transcriptRef.current.trim()) {
          setError("AI refinement is unavailable right now, so a private local draft was prepared instead.");
        }
      } finally {
        updateStatus("review");
      }
    },
    [language, localOnly, reflectionTone, updateStatus],
  );

  const start = useCallback(async () => {
    const sessionId = captureSessionRef.current + 1;
    captureSessionRef.current = sessionId;
    discardRecordingRef.current = false;
    recognitionCanRestartRef.current = false;
    setError(undefined);
    setQueuedForSync(false);
    setDraft(undefined);
    setFinalTranscript("");
    setInterimTranscript("");
    setConfidence(undefined);
    setElapsedSeconds(0);
    setLevels(initialLevels);
    setSpeechSupported(true);
    transcriptRef.current = "";
    confidenceRef.current = undefined;
    chunksRef.current = [];
    saveRequestIdRef.current = undefined;
    recordedAtRef.current = new Date().toISOString();
    if (audioUrlRef.current) {
      URL.revokeObjectURL(audioUrlRef.current);
      audioUrlRef.current = undefined;
    }
    updateStatus("requesting");

    if (window.isSecureContext === false) {
      setError(
        "Microphone permission cannot open from an HTTP or local-network PWA. Remove this shortcut, open MemoraVoice from a valid HTTPS URL, and install it again.",
      );
      setDraft(createDraft("", language, undefined, recordedAtRef.current));
      updateStatus("error");
      return;
    }

    if (!navigator.mediaDevices?.getUserMedia) {
      setError(
        "This installed app cannot access your microphone. Open the same HTTPS site in Chrome or Safari, allow Microphone, then reopen the app.",
      );
      setDraft(createDraft("", language, undefined, recordedAtRef.current));
      updateStatus("error");
      return;
    }

    let stream: MediaStream;
    try {
      stream = await requestMicrophoneStream();
    } catch (captureError) {
      const permissionState =
        readErrorName(captureError) === "NotAllowedError" ||
        readErrorName(captureError) === "PermissionDeniedError"
          ? await readMicrophonePermissionState()
          : undefined;

      if (captureSessionRef.current !== sessionId) {
        return;
      }

      setError(microphoneErrorMessage(captureError, permissionState));
      setDraft(createDraft("", language, undefined, recordedAtRef.current));
      updateStatus("error");
      return;
    }

    if (captureSessionRef.current !== sessionId) {
      stream.getTracks().forEach((track) => track.stop());
      return;
    }

    streamRef.current = stream;

    if (typeof stream.getAudioTracks === "function" && stream.getAudioTracks().length === 0) {
      releaseStream(stream);
      setError(
        "No active microphone input was found. Choose an input device in your system settings, then try again.",
      );
      setDraft(createDraft("", language, undefined, recordedAtRef.current));
      updateStatus("error");
      return;
    }

    try {
      const audioWindow = window as AudioWindow;
      const AudioContextImplementation =
        audioWindow.AudioContext ?? audioWindow.webkitAudioContext;

      if (AudioContextImplementation) {
        const audioContext = new AudioContextImplementation();
        audioContextRef.current = audioContext;
        const analyser = audioContext.createAnalyser();
        const source = audioContext.createMediaStreamSource(stream);
        analyser.fftSize = 64;
        analyser.smoothingTimeConstant = 0.78;
        source.connect(analyser);

        const frequencyData = new Uint8Array(analyser.frequencyBinCount);
        const drawLevels = () => {
          if (captureSessionRef.current !== sessionId) {
            return;
          }

          analyser.getByteFrequencyData(frequencyData);
          const nextLevels = initialLevels.map((_, index) => {
            const bin = frequencyData[Math.min(index * 2, frequencyData.length - 1)] ?? 0;
            return Math.max(0.14, Math.min(1, bin / 180));
          });
          setLevels(nextLevels);
          animationFrameRef.current = window.requestAnimationFrame(drawLevels);
        };
        drawLevels();
      }
    } catch {
      const audioContext = audioContextRef.current;
      audioContextRef.current = null;
      if (audioContext) {
        void audioContext.close().catch(() => undefined);
      }
      setLevels(initialLevels);
    }

    let recorderStarted = false;
    let recorderSetupFailed = false;

    if (typeof MediaRecorder !== "undefined") {
      try {
        const recorderOptions = getRecorderOptions();
        const recorder = recorderOptions
          ? new MediaRecorder(stream, recorderOptions)
          : new MediaRecorder(stream);
        const capturedChunks: Blob[] = [];
        chunksRef.current = capturedChunks;

        recorder.ondataavailable = (event) => {
          if (event.data.size > 0) {
            capturedChunks.push(event.data);
          }
        };
        recorder.onerror = () => {
          if (
            captureSessionRef.current === sessionId &&
            !discardRecordingRef.current
          ) {
            setError(
              "Audio recording was interrupted. Your live transcript is still available.",
            );
          }
        };
        recorder.onstop = () => {
          const shouldProcess =
            captureSessionRef.current === sessionId &&
            !discardRecordingRef.current;

          if (recorderRef.current === recorder) {
            recorderRef.current = null;
          }
          releaseStream(stream);

          if (!shouldProcess) {
            return;
          }

          const blob = new Blob(capturedChunks, {
            type: recorder.mimeType || "audio/webm",
          });
          if (audioUrlRef.current) {
            URL.revokeObjectURL(audioUrlRef.current);
          }
          const audioUrl = blob.size > 0 ? URL.createObjectURL(blob) : undefined;
          audioUrlRef.current = audioUrl;
          void processTranscript(audioUrl);
        };
        recorder.start(500);
        recorderRef.current = recorder;
        recorderStarted = true;
      } catch {
        recorderRef.current = null;
        recorderSetupFailed = true;
      }
    } else {
      recorderSetupFailed = true;
    }

    const speechWindow = window as SpeechWindow;
    const Recognition = speechWindow.SpeechRecognition ?? speechWindow.webkitSpeechRecognition;
    let recognitionStarted = false;
    setSpeechSupported(Boolean(Recognition));

    if (Recognition) {
      let recognition: BrowserSpeechRecognition | null = null;

      try {
        recognition = new Recognition();
        recognition.continuous = true;
        recognition.interimResults = true;
        recognition.lang = language;
        recognition.onresult = (event) => {
          if (captureSessionRef.current !== sessionId) {
            return;
          }

          let interim = "";
          let nextFinal = transcriptRef.current;
          let latestConfidence = confidenceRef.current;

          for (let index = event.resultIndex; index < event.results.length; index += 1) {
            const result = event.results[index];
            const alternative = result?.[0];
            if (!alternative) {
              continue;
            }
            if (result.isFinal) {
              nextFinal = `${nextFinal} ${alternative.transcript}`.trim();
              latestConfidence = alternative.confidence || latestConfidence;
            } else {
              interim += alternative.transcript;
            }
          }

          transcriptRef.current = nextFinal;
          confidenceRef.current = latestConfidence;
          setFinalTranscript(nextFinal);
          setInterimTranscript(interim);
          setConfidence(latestConfidence);
        };
        recognition.onerror = (event) => {
          if (event.error === "no-speech") {
            return;
          }

          recognitionCanRestartRef.current = false;
          if (event.error !== "aborted") {
            setSpeechSupported(false);
            setError("Live transcription paused, but your audio is still recording safely.");
          }
        };
        recognition.onend = () => {
          if (
            captureSessionRef.current === sessionId &&
            recognitionCanRestartRef.current &&
            statusRef.current === "listening"
          ) {
            try {
              recognition?.start();
            } catch {
              recognitionCanRestartRef.current = false;
              setSpeechSupported(false);
              setError("Live transcription paused, but your audio is still recording safely.");
            }
          }
        };
        recognitionRef.current = recognition;
        recognitionCanRestartRef.current = true;
        recognition.start();
        recognitionStarted = true;
      } catch {
        recognitionCanRestartRef.current = false;
        recognitionRef.current = null;
        setSpeechSupported(false);
        try {
          recognition?.stop();
        } catch {
          recognition = null;
        }
      }
    }

    if (!recorderStarted && !recognitionStarted) {
      discardRecordingRef.current = true;
      releaseStream(stream);
      stopVisualizer();
      setError(
        "This browser could not start audio recording. Update it or try a current version of Chrome, Edge, or Safari.",
      );
      setDraft(createDraft("", language, undefined, recordedAtRef.current));
      updateStatus("error");
      return;
    }

    if (recorderSetupFailed) {
      setError(
        "Audio recording is unavailable in this browser, but your live transcript is still being captured.",
      );
    } else if (Recognition && !recognitionStarted) {
      setError("Live transcription is unavailable, but your audio is recording safely.");
    }

    updateStatus("listening");
    timerRef.current = window.setInterval(
      () => setElapsedSeconds((seconds) => seconds + 1),
      1000,
    );
  }, [
    language,
    processTranscript,
    releaseStream,
    stopVisualizer,
    updateStatus,
  ]);

  const stop = useCallback(() => {
    setError(undefined);
    updateStatus("processing");
    recognitionCanRestartRef.current = false;
    try {
      recognitionRef.current?.stop();
    } catch {
      recognitionRef.current = null;
    }
    recognitionRef.current = null;
    stopVisualizer();

    const recorder = recorderRef.current;
    if (recorder && recorder.state !== "inactive") {
      try {
        recorder.stop();
        return;
      } catch {
        recorderRef.current = null;
        setError("The recording ended unexpectedly, but any captured words are still available.");
      }
    }

    releaseStream(streamRef.current);
    void processTranscript();
  }, [processTranscript, releaseStream, stopVisualizer, updateStatus]);

  const reset = useCallback(() => {
    captureSessionRef.current += 1;
    discardRecordingRef.current = true;
    recognitionCanRestartRef.current = false;
    try {
      recognitionRef.current?.stop();
    } catch {
      recognitionRef.current = null;
    }
    recognitionRef.current = null;

    const recorder = recorderRef.current;
    if (recorder) {
      recorder.ondataavailable = null;
      recorder.onerror = null;
      recorder.onstop = null;
      if (recorder.state !== "inactive") {
        try {
          recorder.stop();
        } catch {
          recorderRef.current = null;
        }
      }
    }
    recorderRef.current = null;
    releaseStream(streamRef.current);
    stopVisualizer();
    if (audioUrlRef.current) {
      URL.revokeObjectURL(audioUrlRef.current);
      audioUrlRef.current = undefined;
    }
    setError(undefined);
    setQueuedForSync(false);
    setDraft(undefined);
    setFinalTranscript("");
    setInterimTranscript("");
    setConfidence(undefined);
    setElapsedSeconds(0);
    setLevels(initialLevels);
    setSpeechSupported(true);
    transcriptRef.current = "";
    confidenceRef.current = undefined;
    chunksRef.current = [];
    saveRequestIdRef.current = undefined;
    recordedAtRef.current = new Date().toISOString();
    updateStatus("idle");
  }, [releaseStream, stopVisualizer, updateStatus]);

  const typeInstead = useCallback(() => {
    setError(undefined);
    setDraft(createDraft("", language, undefined, recordedAtRef.current));
    updateStatus("review");
  }, [language, updateStatus]);

  const requestLocation = useCallback(() => {
    if (!locationEnabled) {
      setError("Location sharing is off in Settings. Turn it on when you want to add a place.");
      return;
    }

    if (window.isSecureContext === false) {
      setError(
        "Location needs a secure HTTPS app. Open MemoraVoice from its HTTPS address, or save without a place.",
      );
      return;
    }

    if (!navigator.geolocation || !draft) {
      setError("Location is unavailable in this browser. Your memory can still be saved privately.");
      return;
    }

    navigator.geolocation.getCurrentPosition(
      (position) => {
        const latitude = Number(position.coords.latitude.toFixed(3));
        const longitude = Number(position.coords.longitude.toFixed(3));
        const location = {
          accuracy: Math.round(position.coords.accuracy),
          label: `${latitude.toFixed(3)}, ${longitude.toFixed(3)}`,
          latitude,
          longitude,
        };
        setDraft((current) =>
          current
            ? {
                ...current,
                location,
              }
            : current,
        );

        void fetch(
          `/api/location/reverse?latitude=${encodeURIComponent(latitude)}&longitude=${encodeURIComponent(longitude)}`,
          { cache: "no-store" },
        )
          .then(async (response) => {
            if (!response.ok) {
              return;
            }

            const payload = (await response.json()) as {
              data?: { label?: string };
            };
            const locationLabel = payload.data?.label;
            if (!locationLabel) {
              return;
            }

            setDraft((current) =>
              current?.location?.latitude === latitude &&
              current.location.longitude === longitude
                ? {
                    ...current,
                    location: {
                      ...current.location,
                      label: locationLabel,
                    },
                  }
                : current,
            );
          })
          .catch(() => undefined);
      },
      (locationError) => {
        if (locationError.code !== locationError.PERMISSION_DENIED) {
          setError(locationErrorMessage(locationError));
          return;
        }

        void readLocationPermissionState().then((permissionState) => {
          setError(locationErrorMessage(locationError, permissionState));
        });
      },
      { enableHighAccuracy: false, maximumAge: 300000, timeout: 8000 },
    );
  }, [draft, locationEnabled]);

  const save = useCallback(async () => {
    if (!draft) {
      return;
    }

    const clientRequestId = saveRequestIdRef.current ?? createVoiceQueueId();
    saveRequestIdRef.current = clientRequestId;

    if (localOnly || !navigator.onLine) {
      enqueueOfflineVoiceDraft(queueScope, draft, clientRequestId);
      setQueuedForSync(true);
      updateStatus("saved");
      return "queued" as const;
    }

    try {
      const response = await fetch("/api/memories", {
        body: JSON.stringify({
          ...toMemoryCreateInput(draft),
          clientRequestId,
          rawTranscript: transcriptRef.current || draft.transcript,
        }),
        headers: { "Content-Type": "application/json" },
        method: "POST",
      });

      if (!response.ok) {
        throw new Error("save unavailable");
      }
      setQueuedForSync(false);
      updateStatus("saved");
      return "stored" as const;
    } catch {
      enqueueOfflineVoiceDraft(queueScope, draft, clientRequestId);
      setQueuedForSync(true);
      updateStatus("saved");
      return "queued" as const;
    }
  }, [draft, localOnly, queueScope, updateStatus]);

  useEffect(
    () => () => {
      captureSessionRef.current += 1;
      discardRecordingRef.current = true;
      recognitionCanRestartRef.current = false;
      try {
        recognitionRef.current?.stop();
      } catch {
        recognitionRef.current = null;
      }

      const recorder = recorderRef.current;
      if (recorder) {
        recorder.ondataavailable = null;
        recorder.onerror = null;
        recorder.onstop = null;
        if (recorder.state !== "inactive") {
          try {
            recorder.stop();
          } catch {
            recorderRef.current = null;
          }
        }
      }
      recorderRef.current = null;
      releaseStream(streamRef.current);
      stopVisualizer();
      if (audioUrlRef.current) {
        URL.revokeObjectURL(audioUrlRef.current);
        audioUrlRef.current = undefined;
      }
    },
    [releaseStream, stopVisualizer],
  );

  return {
    confidence,
    draft,
    elapsedSeconds,
    error,
    finalTranscript,
    interimTranscript,
    language,
    levels,
    queuedForSync,
    requestLocation,
    reset,
    save,
    setDraft,
    setLanguage,
    speechSupported,
    start,
    status,
    stop,
    typeInstead,
  };
}
