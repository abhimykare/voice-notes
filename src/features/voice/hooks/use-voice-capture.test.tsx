import { act, cleanup, renderHook } from "@testing-library/react";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { useThemeStore } from "@/features/settings/store/theme-store";
import { useVoiceCapture } from "@/features/voice/hooks/use-voice-capture";

interface FakeRecorder {
  mimeType: string;
  ondataavailable: ((event: { data: Blob }) => void) | null;
  onstop: (() => void) | null;
  start: ReturnType<typeof vi.fn>;
  state: RecordingState;
  stop: ReturnType<typeof vi.fn>;
}

interface FakeRecognition {
  continuous: boolean;
  interimResults: boolean;
  lang: string;
  onend: (() => void) | null;
  onerror: ((event: { error: string }) => void) | null;
  onresult: ((event: unknown) => void) | null;
  start: ReturnType<typeof vi.fn>;
  stop: ReturnType<typeof vi.fn>;
}

const originalMediaDevices = Object.getOwnPropertyDescriptor(
  Navigator.prototype,
  "mediaDevices",
);
const originalPermissions = Object.getOwnPropertyDescriptor(
  Navigator.prototype,
  "permissions",
);
const originalGeolocation = Object.getOwnPropertyDescriptor(
  Navigator.prototype,
  "geolocation",
);
const originalCreateObjectUrl = Object.getOwnPropertyDescriptor(URL, "createObjectURL");
const originalRevokeObjectUrl = Object.getOwnPropertyDescriptor(URL, "revokeObjectURL");

let recorder: FakeRecorder | undefined;
let recognition: FakeRecognition | undefined;
let applyConstraints: ReturnType<typeof vi.fn>;
let trackStop: ReturnType<typeof vi.fn>;

function rememberRecorder(instance: FakeRecorder) {
  recorder = instance;
}

function rememberRecognition(instance: FakeRecognition) {
  recognition = instance;
}

function installMediaDevices(
  getUserMedia: ReturnType<typeof vi.fn>,
) {
  Object.defineProperty(navigator, "mediaDevices", {
    configurable: true,
    value: { getUserMedia },
  });
}

function installPermissions(query: ReturnType<typeof vi.fn> | undefined) {
  Object.defineProperty(navigator, "permissions", {
    configurable: true,
    value: query ? { query } : undefined,
  });
}

function createStream(
  constraintError?: unknown,
  throwConstraintSynchronously = false,
) {
  trackStop = vi.fn();
  if (constraintError && throwConstraintSynchronously) {
    applyConstraints = vi.fn(() => {
      throw constraintError;
    });
  } else {
    applyConstraints = constraintError
      ? vi.fn().mockRejectedValue(constraintError)
      : vi.fn().mockResolvedValue(undefined);
  }
  const track = {
    applyConstraints,
    stop: trackStop,
  };

  return {
    getAudioTracks: vi.fn(() => [track]),
    getTracks: vi.fn(() => [track]),
  } as unknown as MediaStream;
}

function installAudioContext() {
  const analyser = {
    fftSize: 0,
    frequencyBinCount: 32,
    getByteFrequencyData: vi.fn(),
    smoothingTimeConstant: 0,
  };
  const source = { connect: vi.fn() };

  vi.stubGlobal(
    "AudioContext",
    class {
      close = vi.fn().mockResolvedValue(undefined);
      createAnalyser = vi.fn(() => analyser);
      createMediaStreamSource = vi.fn(() => source);
    },
  );
}

function installMediaRecorder() {
  vi.stubGlobal(
    "MediaRecorder",
    class {
      mimeType = "audio/webm";
      ondataavailable: ((event: { data: Blob }) => void) | null = null;
      onstop: (() => void) | null = null;
      start = vi.fn(() => {
        this.state = "recording";
      });
      state: RecordingState = "inactive";
      stop = vi.fn(() => {
        this.state = "inactive";
        this.ondataavailable?.({ data: new Blob(["recorded voice"]) });
        this.onstop?.();
      });

      constructor() {
        rememberRecorder(this);
      }
    },
  );
}

function installSpeechRecognition(start: ReturnType<typeof vi.fn>) {
  class Recognition {
    continuous = false;
    interimResults = false;
    lang = "";
    onend: (() => void) | null = null;
    onerror: ((event: { error: string }) => void) | null = null;
    onresult: ((event: unknown) => void) | null = null;
    start = start;
    stop = vi.fn();

    constructor() {
      rememberRecognition(this);
    }
  }

  Object.defineProperty(window, "SpeechRecognition", {
    configurable: true,
    value: Recognition,
  });
}

describe("useVoiceCapture browser capture", () => {
  beforeEach(() => {
    vi.useFakeTimers();
    recorder = undefined;
    recognition = undefined;
    applyConstraints = vi.fn();
    trackStop = vi.fn();
    localStorage.clear();
    useThemeStore.setState({
      locationEnabled: true,
      reflectionTone: "warm",
      voiceLanguage: "en-IN",
    });
    vi.stubGlobal("requestAnimationFrame", vi.fn(() => 1));
    vi.stubGlobal("cancelAnimationFrame", vi.fn());
    Object.defineProperty(URL, "createObjectURL", {
      configurable: true,
      value: vi.fn(() => "blob:recorded-voice"),
    });
    Object.defineProperty(URL, "revokeObjectURL", {
      configurable: true,
      value: vi.fn(),
    });
    delete (window as Window & { SpeechRecognition?: unknown }).SpeechRecognition;
    delete (window as Window & { webkitSpeechRecognition?: unknown })
      .webkitSpeechRecognition;
  });

  afterEach(() => {
    cleanup();
    vi.runOnlyPendingTimers();
    vi.useRealTimers();
    vi.unstubAllGlobals();
    delete (window as Window & { SpeechRecognition?: unknown }).SpeechRecognition;
    delete (window as Window & { webkitSpeechRecognition?: unknown })
      .webkitSpeechRecognition;

    Reflect.deleteProperty(navigator, "mediaDevices");
    if (originalMediaDevices) {
      Object.defineProperty(
        Navigator.prototype,
        "mediaDevices",
        originalMediaDevices,
      );
    }

    Reflect.deleteProperty(navigator, "permissions");
    if (originalPermissions) {
      Object.defineProperty(
        Navigator.prototype,
        "permissions",
        originalPermissions,
      );
    }

    Reflect.deleteProperty(navigator, "geolocation");
    if (originalGeolocation) {
      Object.defineProperty(
        Navigator.prototype,
        "geolocation",
        originalGeolocation,
      );
    }

    if (originalCreateObjectUrl) {
      Object.defineProperty(URL, "createObjectURL", originalCreateObjectUrl);
    } else {
      Reflect.deleteProperty(URL, "createObjectURL");
    }

    if (originalRevokeObjectUrl) {
      Object.defineProperty(URL, "revokeObjectURL", originalRevokeObjectUrl);
    } else {
      Reflect.deleteProperty(URL, "revokeObjectURL");
    }
  });

  it("keeps recording when audio visualization setup fails", async () => {
    const getUserMedia = vi.fn().mockResolvedValue(createStream());
    installMediaDevices(getUserMedia);
    installMediaRecorder();
    vi.stubGlobal(
      "AudioContext",
      class {
        constructor() {
          throw new Error("audio context unavailable");
        }
      },
    );
    const { result, unmount } = renderHook(() =>
      useVoiceCapture("test-user", true),
    );

    await act(async () => result.current.start());

    expect(result.current.status).toBe("listening");
    expect(recorder?.state).toBe("recording");
    expect(trackStop).not.toHaveBeenCalled();
    unmount();
  });

  it("keeps recording when live transcription cannot start", async () => {
    const getUserMedia = vi.fn().mockResolvedValue(createStream());
    installMediaDevices(getUserMedia);
    installAudioContext();
    installMediaRecorder();
    installSpeechRecognition(
      vi.fn(() => {
        throw new DOMException("speech unavailable", "NotAllowedError");
      }),
    );
    const { result, unmount } = renderHook(() =>
      useVoiceCapture("test-user", true),
    );

    await act(async () => result.current.start());

    expect(result.current.status).toBe("listening");
    expect(result.current.speechSupported).toBe(false);
    expect(recorder?.state).toBe("recording");
    expect(recognition?.start).toHaveBeenCalledOnce();
    expect(trackStop).not.toHaveBeenCalled();
    unmount();
  });

  it("shows standalone recovery when the Permissions API reports a denial", async () => {
    const getUserMedia = vi
      .fn()
      .mockRejectedValue(new DOMException("permission denied", "NotAllowedError"));
    const queryPermission = vi.fn().mockResolvedValue({ state: "denied" });
    installMediaDevices(getUserMedia);
    installPermissions(queryPermission);
    installAudioContext();
    installMediaRecorder();
    vi.stubGlobal(
      "matchMedia",
      vi.fn((query: string) => ({
        matches: query === "(display-mode: standalone)",
      })),
    );
    const { result } = renderHook(() => useVoiceCapture("test-user", true));

    await act(async () => result.current.start());

    expect(result.current.status).toBe("error");
    expect(result.current.error).toBe(
      "Microphone permission is blocked. Open your phone Settings, allow Microphone for MemoraVoice, then reopen the app. On Android, you can also allow it for this site in Chrome first.",
    );
    expect(queryPermission).toHaveBeenCalledOnce();
    expect(queryPermission).toHaveBeenCalledWith({ name: "microphone" });
    expect(recorder).toBeUndefined();
  });

  it("uses prompt recovery when the Permissions API cannot query microphone", async () => {
    const getUserMedia = vi
      .fn()
      .mockRejectedValue(new DOMException("permission denied", "NotAllowedError"));
    const queryPermission = vi
      .fn()
      .mockRejectedValue(new TypeError("microphone permission is unsupported"));
    installMediaDevices(getUserMedia);
    installPermissions(queryPermission);
    const { result } = renderHook(() => useVoiceCapture("test-user", true));

    await act(async () => result.current.start());

    expect(result.current.status).toBe("error");
    expect(result.current.error).toBe(
      "Microphone access was not allowed. Tap Try again and choose Allow, or enable Microphone in your phone's app settings.",
    );
    expect(queryPermission).toHaveBeenCalledOnce();
  });

  it("shows standalone settings recovery when microphone permission cannot be queried", async () => {
    const getUserMedia = vi
      .fn()
      .mockRejectedValue(new DOMException("permission denied", "NotAllowedError"));
    const queryPermission = vi
      .fn()
      .mockRejectedValue(new TypeError("microphone permission is unsupported"));
    installMediaDevices(getUserMedia);
    installPermissions(queryPermission);
    vi.stubGlobal(
      "matchMedia",
      vi.fn((query: string) => ({
        matches: query === "(display-mode: standalone)",
      })),
    );
    const { result } = renderHook(() => useVoiceCapture("test-user", true));

    await act(async () => result.current.start());

    expect(result.current.status).toBe("error");
    expect(result.current.error).toBe(
      "The installed app could not open the microphone. If no permission prompt appears, allow Microphone for MemoraVoice in your phone Settings. On Android, you can also allow this site in Chrome first.",
    );
    expect(queryPermission).toHaveBeenCalledOnce();
  });

  it("explains the system privacy toggle when browser permission is granted", async () => {
    const getUserMedia = vi
      .fn()
      .mockRejectedValue(new DOMException("permission denied", "NotAllowedError"));
    const queryPermission = vi.fn().mockResolvedValue({ state: "granted" });
    installMediaDevices(getUserMedia);
    installPermissions(queryPermission);
    const { result } = renderHook(() => useVoiceCapture("test-user", true));

    await act(async () => result.current.start());

    expect(result.current.status).toBe("error");
    expect(result.current.error).toBe(
      "Browser permission is allowed, but your phone is blocking the microphone. Turn on system Microphone access in Quick Settings or Privacy settings, then try again.",
    );
    expect(queryPermission).toHaveBeenCalledWith({ name: "microphone" });
  });

  it("explains when the browser cannot find a microphone", async () => {
    const getUserMedia = vi
      .fn()
      .mockRejectedValue(new DOMException("device missing", "NotFoundError"));
    installMediaDevices(getUserMedia);
    const { result } = renderHook(() => useVoiceCapture("test-user", true));

    await act(async () => result.current.start());

    expect(result.current.status).toBe("error");
    expect(result.current.error).toBe(
      "No microphone was found. Connect one or choose an input device in your system settings, then try again.",
    );
    expect(getUserMedia).toHaveBeenCalledOnce();
  });

  it("explains when another app or the system prevents microphone access", async () => {
    const getUserMedia = vi
      .fn()
      .mockRejectedValue(new DOMException("device busy", "NotReadableError"));
    installMediaDevices(getUserMedia);
    const { result } = renderHook(() => useVoiceCapture("test-user", true));

    await act(async () => result.current.start());

    expect(result.current.status).toBe("error");
    expect(result.current.error).toBe(
      "Your microphone could not be opened. Close other apps using it, then try again.",
    );
    expect(getUserMedia).toHaveBeenCalledOnce();
  });

  it("requires a secure context before asking for microphone access", async () => {
    const getUserMedia = vi.fn();
    installMediaDevices(getUserMedia);
    vi.stubGlobal("isSecureContext", false);
    const { result } = renderHook(() => useVoiceCapture("test-user", true));

    await act(async () => result.current.start());

    expect(result.current.status).toBe("error");
    expect(result.current.error).toBe(
      "Microphone permission cannot open from an HTTP or local-network PWA. Remove this shortcut, open MemoraVoice from a valid HTTPS URL, and install it again.",
    );
    expect(getUserMedia).not.toHaveBeenCalled();
  });

  it("keeps shared locations approximate", () => {
    const getCurrentPosition = vi.fn(
      (success: PositionCallback) =>
        success({
          coords: {
            accuracy: 18.4,
            altitude: null,
            altitudeAccuracy: null,
            heading: null,
            latitude: 12.34567,
            longitude: 77.65432,
            speed: null,
            toJSON: () => ({}),
          },
          timestamp: Date.now(),
          toJSON: () => ({}),
        }),
    );
    Object.defineProperty(navigator, "geolocation", {
      configurable: true,
      value: { getCurrentPosition },
    });
    vi.stubGlobal("fetch", vi.fn().mockRejectedValue(new Error("offline")));
    const { result } = renderHook(() => useVoiceCapture("test-user", true));

    act(() => result.current.typeInstead());
    act(() => result.current.requestLocation());

    expect(result.current.draft?.location).toEqual({
      accuracy: 18,
      label: "12.346, 77.654",
      latitude: 12.346,
      longitude: 77.654,
    });
  });

  it("explains how to recover a blocked location permission", async () => {
    const locationError = {
      code: 1,
      message: "permission denied",
      PERMISSION_DENIED: 1,
      POSITION_UNAVAILABLE: 2,
      TIMEOUT: 3,
    } as GeolocationPositionError;
    Object.defineProperty(navigator, "geolocation", {
      configurable: true,
      value: {
        getCurrentPosition: (_success: PositionCallback, error: PositionErrorCallback) =>
          error(locationError),
      },
    });
    const queryPermission = vi.fn().mockResolvedValue({ state: "denied" });
    installPermissions(queryPermission);
    const { result } = renderHook(() => useVoiceCapture("test-user", true));

    act(() => result.current.typeInstead());
    await act(async () => result.current.requestLocation());

    expect(result.current.error).toBe(
      "Location is blocked. Allow it in this site's browser settings, then try again.",
    );
    expect(queryPermission).toHaveBeenCalledWith({ name: "geolocation" });
  });

  it("keeps listening when best-effort track constraints fail", async () => {
    const stream = createStream(
      new DOMException("constraints unavailable", "OverconstrainedError"),
    );
    const getUserMedia = vi.fn().mockResolvedValue(stream);
    installMediaDevices(getUserMedia);
    installAudioContext();
    installMediaRecorder();
    const { result, unmount } = renderHook(() =>
      useVoiceCapture("test-user", true),
    );

    await act(async () => result.current.start());

    expect(getUserMedia).toHaveBeenCalledOnce();
    expect(getUserMedia).toHaveBeenCalledWith({ audio: true });
    expect(applyConstraints).toHaveBeenCalledOnce();
    expect(applyConstraints).toHaveBeenCalledWith({
      autoGainControl: true,
      echoCancellation: true,
      noiseSuppression: true,
    });
    expect(result.current.status).toBe("listening");
    expect(recorder?.state).toBe("recording");
    unmount();
  });

  it("keeps listening when track constraints throw synchronously", async () => {
    const stream = createStream(
      new DOMException("constraints unavailable", "OverconstrainedError"),
      true,
    );
    const getUserMedia = vi.fn().mockResolvedValue(stream);
    installMediaDevices(getUserMedia);
    installAudioContext();
    installMediaRecorder();
    const { result, unmount } = renderHook(() =>
      useVoiceCapture("test-user", true),
    );

    await act(async () => result.current.start());

    expect(getUserMedia).toHaveBeenCalledOnce();
    expect(applyConstraints).toHaveBeenCalledOnce();
    expect(result.current.status).toBe("listening");
    expect(result.current.error).toBeUndefined();
    expect(recorder?.state).toBe("recording");
    expect(trackStop).not.toHaveBeenCalled();
    unmount();
  });

  it("stops the recorder before its media track and prepares the captured audio", async () => {
    const getUserMedia = vi.fn().mockResolvedValue(createStream());
    installMediaDevices(getUserMedia);
    installAudioContext();
    installMediaRecorder();
    const { result } = renderHook(() => useVoiceCapture("test-user", true));

    await act(async () => result.current.start());
    act(() => result.current.stop());

    expect(recorder?.stop).toHaveBeenCalledOnce();
    expect(trackStop).toHaveBeenCalledOnce();
    expect(recorder!.stop.mock.invocationCallOrder[0]).toBeLessThan(
      trackStop.mock.invocationCallOrder[0]!,
    );

    await act(async () => vi.advanceTimersByTimeAsync(850));

    expect(result.current.status).toBe("review");
    expect(result.current.draft?.audioUrl).toBe("blob:recorded-voice");
    expect(URL.createObjectURL).toHaveBeenCalledOnce();
  });

  it("discards queued recorder callbacks when the capture is reset", async () => {
    const getUserMedia = vi.fn().mockResolvedValue(createStream());
    installMediaDevices(getUserMedia);
    installAudioContext();
    installMediaRecorder();
    const { result } = renderHook(() => useVoiceCapture("test-user", true));

    await act(async () => result.current.start());
    const queuedData = recorder?.ondataavailable;
    const queuedStop = recorder?.onstop;

    act(() => result.current.reset());
    act(() => {
      queuedData?.({ data: new Blob(["late recorded voice"]) });
      queuedStop?.();
    });
    await act(async () => vi.advanceTimersByTimeAsync(1_000));

    expect(result.current.status).toBe("idle");
    expect(result.current.draft).toBeUndefined();
    expect(recorder?.stop).toHaveBeenCalledOnce();
    expect(URL.createObjectURL).not.toHaveBeenCalled();
  });

  it("discards queued recorder callbacks when the capture unmounts", async () => {
    const getUserMedia = vi.fn().mockResolvedValue(createStream());
    installMediaDevices(getUserMedia);
    installAudioContext();
    installMediaRecorder();
    const { result, unmount } = renderHook(() =>
      useVoiceCapture("test-user", true),
    );

    await act(async () => result.current.start());
    const queuedData = recorder?.ondataavailable;
    const queuedStop = recorder?.onstop;

    unmount();
    act(() => {
      queuedData?.({ data: new Blob(["late recorded voice"]) });
      queuedStop?.();
    });
    await act(async () => vi.advanceTimersByTimeAsync(1_000));

    expect(recorder?.stop).toHaveBeenCalledOnce();
    expect(trackStop).toHaveBeenCalled();
    expect(URL.createObjectURL).not.toHaveBeenCalled();
  });
});
