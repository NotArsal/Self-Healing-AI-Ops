/**
 * Live data hooks.
 *
 * Two different problems, two different mechanisms, on purpose:
 *
 *   incident progress  WebSocket. Events are pushed the instant a loop stage
 *                      starts or finishes. The browser never polls for them.
 *   system health      a 5s interval. These are cheap independent probes with
 *                      no event source behind them; a socket would need the
 *                      backend to invent a change-detection tick to feed it.
 *
 * That split is the honest reading of "the browser must not poll aggressively
 * to simulate realtime": the thing that must be live is live, and a health
 * readout refreshing every five seconds is a readout, not a simulation.
 */

"use client";

import { useCallback, useEffect, useRef, useState } from "react";

import {
  api,
  type AppCreate,
  type AppHealth,
  type FleetMetrics,
  type Incident,
  type LoopEvent,
  type ModeState,
  type System,
  type TargetApp,
  wsUrl,
} from "./api";

const HEALTH_INTERVAL_MS = 5000;
const RECONNECT_MS = 2000;

export function useSystem(): {
  system: System | null;
  error: string;
  stale: boolean;
  lastReceivedAt: string;
  refresh: () => void;
} {
  const [system, setSystem] = useState<System | null>(null);
  const [error, setError] = useState("");
  const [lastReceivedAt, setLastReceivedAt] = useState("");
  // `/v1/system` probes the target, Ollama and Prometheus, so it can take
  // longer than the poll interval. Without this guard the interval stacks
  // overlapping requests and the slowest response wins, which reads as the
  // health panel flickering between stale and fresh state.
  const inFlight = useRef(false);

  const load = useCallback(async () => {
    if (inFlight.current) return;
    inFlight.current = true;
    // CATCH, NOT JUST FINALLY, and the difference is the whole point of this
    // panel. `api.GET` REJECTS when the control plane is not answering - a
    // browser `fetch` to a closed port throws - so the `err || !data` branch
    // below never ran, `setError` was never called, and the health panel went
    // on rendering its last good reading. Measured 2026-11-05 with the API
    // stopped: eight dependency rows all green, including "Kavach control
    // plane - ok", while that control plane was not running. The panel whose
    // only job is to report health was the last thing to notice it was gone.
    const unreachable =
      "Cannot reach the Kavach control plane. Start it with `make dev-api`.";
    try {
      const { data, error: err } = await api.GET("/v1/system");
      if (err || !data) {
        setError(unreachable);
        return;
      }
      setSystem(data);
      setLastReceivedAt(new Date().toISOString());
      setError("");
    } catch {
      setError(unreachable);
    } finally {
      inFlight.current = false;
    }
  }, []);

  useEffect(() => {
    void load();
    const id = setInterval(() => void load(), HEALTH_INTERVAL_MS);
    return () => clearInterval(id);
  }, [load]);

  return {
    system,
    error,
    stale: Boolean(error && system),
    lastReceivedAt,
    refresh: () => void load(),
  };
}

/**
 * Loop events over the WebSocket, de-duplicated by `seq` plus `at`.
 *
 * The replay buffer the server sends on connect can overlap what is already
 * held, and a reconnect re-sends it. Without de-duplication a dropped
 * connection would duplicate the whole timeline.
 *
 * `seq` ALONE IS NOT AN IDENTITY. It is a counter in the API process and
 * starts again at 1 when the API restarts. Keyed on `seq` alone, every event
 * after a restart was dropped as already seen, so the timeline froze until the
 * page was reloaded. Each event carries the server's `at` timestamp, so the
 * pair stays unique across restarts. Events are also ordered by `at`, so the
 * new process's low numbers land after the old ones instead of before them.
 */
// ponytail: `at` ordering trusts the server clock; a backwards clock step
// would misorder lines. A server boot id on each event fixes that if it shows.
const eventKey = (e: LoopEvent): string => `${e.seq}|${e.at}`;
const byTime = (a: LoopEvent, b: LoopEvent): number =>
  a.at < b.at ? -1 : a.at > b.at ? 1 : a.seq - b.seq;

type SocketPhase = "connecting" | "open" | "reconnecting" | "closed";

export function useEvents(): {
  events: LoopEvent[];
  connected: boolean;
  socketPhase: SocketPhase;
} {
  const [events, setEvents] = useState<LoopEvent[]>([]);
  const [socketPhase, setSocketPhase] = useState<SocketPhase>("connecting");
  const seen = useRef<Set<string>>(new Set());

  useEffect(() => {
    let socket: WebSocket | null = null;
    let timer: ReturnType<typeof setTimeout> | null = null;
    let closed = false;

    const connect = (): void => {
      if (closed) return;
      setSocketPhase((prev) => (prev === "reconnecting" ? "reconnecting" : "connecting"));
      try {
        socket = new WebSocket(wsUrl());
      } catch {
        setSocketPhase("reconnecting");
        timer = setTimeout(connect, RECONNECT_MS);
        return;
      }
      socket.onopen = () => setSocketPhase("open");
      socket.onmessage = (message: MessageEvent<string>) => {
        let event: LoopEvent;
        try {
          event = JSON.parse(message.data) as LoopEvent;
        } catch {
          return;
        }
        const key = eventKey(event);
        if (seen.current.has(key)) return;
        seen.current.add(key);
        setEvents((previous) => [...previous, event].sort(byTime));
      };
      socket.onclose = () => {
        if (closed) {
          setSocketPhase("closed");
          return;
        }
        setSocketPhase("reconnecting");
        timer = setTimeout(connect, RECONNECT_MS);
      };
      socket.onerror = () => socket?.close();
    };

    connect();
    return () => {
      closed = true;
      setSocketPhase("closed");
      if (timer) clearTimeout(timer);
      socket?.close();
    };
  }, []);

  return { events, connected: socketPhase === "open", socketPhase };
}

export type PolledState<T> = {
  data: T | null;
  loading: boolean;
  failed: boolean;
  stale: boolean;
  lastReceivedAt: string;
  refresh: () => void;
};

/**
 * Load now and again every `everyMs`, for the read-only pages (History, Logs,
 * Metrics, Traces) and AutoCheckSwitch. Distinguishes initial loading, empty
 * results, first-request failure, and retained readings after refresh failure.
 *
 * `fetcher` must be stable (module level or useCallback), or every render
 * restarts the timer.
 */
const DEFAULT_POLL_TIMEOUT_MS = 12_000;

type PollState<T> =
  | { phase: "loading"; data: null; lastReceivedAt: "" }
  | { phase: "loaded"; data: T; lastReceivedAt: string }
  | { phase: "error"; data: null; lastReceivedAt: "" }
  | { phase: "stale"; data: T; lastReceivedAt: string };

export function usePolled<T>(
  fetcher: (signal?: AbortSignal) => Promise<{ data?: T; error?: unknown }>,
  everyMs: number,
  timeoutMs = DEFAULT_POLL_TIMEOUT_MS,
): PolledState<T> {
  const [pollState, setPollState] = useState<PollState<T>>({
    phase: "loading",
    data: null,
    lastReceivedAt: "",
  });
  const runRef = useRef<() => void>(() => {});
  const prevFetcherRef = useRef(fetcher);

  useEffect(() => {
    let cancelled = false;
    let requestSeq = 0;
    let currentPending = false;
    let activeTimeout: ReturnType<typeof setTimeout> | null = null;
    let activeController: AbortController | null = null;

    const toFailureState = (prev: PollState<T>): PollState<T> =>
      prev.data !== null
        ? { phase: "stale", data: prev.data, lastReceivedAt: prev.lastReceivedAt }
        : { phase: "error", data: null, lastReceivedAt: "" };

    if (prevFetcherRef.current !== fetcher) {
      prevFetcherRef.current = fetcher;
      setPollState({ phase: "loading", data: null, lastReceivedAt: "" });
    }

    const clearActive = (): void => {
      if (activeTimeout !== null) {
        clearTimeout(activeTimeout);
        activeTimeout = null;
      }
      if (activeController) {
        activeController.abort();
        activeController = null;
      }
    };

    setPollState((prev) =>
      prev.data === null
        ? { phase: "loading", data: null, lastReceivedAt: "" }
        : prev,
    );
    const run = (): void => {
      clearActive();
      const seq = ++requestSeq;
      currentPending = true;
      let timedOut = false;
      const controller =
        typeof AbortController !== "undefined" ? new AbortController() : null;
      activeController = controller;
      const attemptTimeout = setTimeout(() => {
        if (cancelled || seq !== requestSeq) return;
        timedOut = true;
        currentPending = false;
        activeTimeout = null;
        if (activeController === controller) {
          controller?.abort();
          activeController = null;
        }
        setPollState(toFailureState);
      }, timeoutMs);
      activeTimeout = attemptTimeout;

      fetcher(controller?.signal).then(
        (r) => {
          if (timedOut) return;
          if (seq === requestSeq) {
            currentPending = false;
            if (activeTimeout === attemptTimeout) {
              clearTimeout(attemptTimeout);
              activeTimeout = null;
            }
            if (activeController === controller) {
              activeController = null;
            }
          }
          if (cancelled || seq !== requestSeq) return;
          if (r.data !== undefined) {
            setPollState({
              phase: "loaded",
              data: r.data,
              lastReceivedAt: new Date().toISOString(),
            });
          } else {
            setPollState(toFailureState);
          }
        },
        () => {
          if (timedOut) return;
          if (seq === requestSeq) {
            currentPending = false;
            if (activeTimeout === attemptTimeout) {
              clearTimeout(attemptTimeout);
              activeTimeout = null;
            }
            if (activeController === controller) {
              activeController = null;
            }
          }
          if (cancelled || seq !== requestSeq) return;
          setPollState(toFailureState);
        },
      );
    };
    runRef.current = run;
    run();
    const timer = setInterval(() => {
      if (!currentPending) run();
    }, everyMs);
    return () => {
      cancelled = true;
      runRef.current = () => {};
      clearInterval(timer);
      clearActive();
    };
  }, [fetcher, everyMs, timeoutMs]);

  const refresh = useCallback(() => {
    runRef.current();
  }, []);

  return {
    data: pollState.data,
    loading: pollState.phase === "loading",
    failed: pollState.phase === "error" || pollState.phase === "stale",
    stale: pollState.phase === "stale",
    lastReceivedAt: pollState.lastReceivedAt,
    refresh,
  };
}

/**
 * One incident's stored timeline with loading/error distinction for `/traces`.
 * Preserves previously loaded timings for the same incident across retries and
 * clears synchronously when switching to another incident.
 */
export function useStoredEventsState(incidentId: string): {
  events: LoopEvent[];
  loading: boolean;
  failed: boolean;
  stale: boolean;
  lastReceivedAt: string;
  refresh: () => void;
} {
  const [snapshot, setSnapshot] = useState<{
    incidentId: string;
    events: LoopEvent[];
    lastReceivedAt: string;
  } | null>(null);
  const [loading, setLoading] = useState(false);
  const [failed, setFailed] = useState(false);
  const runRef = useRef<() => void>(() => {});

  useEffect(() => {
    let cancelled = false;
    let requestSeq = 0;
    setFailed(false);
    if (!incidentId) {
      setSnapshot(null);
      setLoading(false);
      return;
    }

    const run = (): void => {
      const seq = ++requestSeq;
      setLoading(true);
      api
        .GET("/v1/incidents/{incident_id}/events", {
          params: { path: { incident_id: incidentId } },
        })
        .then(
          ({ data, error }) => {
            if (cancelled || seq !== requestSeq) return;
            setLoading(false);
            if (error || !data) {
              setFailed(true);
              return;
            }
            setFailed(false);
            setSnapshot({
              incidentId,
              events: data,
              lastReceivedAt: new Date().toISOString(),
            });
          },
          () => {
            if (cancelled || seq !== requestSeq) return;
            setLoading(false);
            setFailed(true);
          },
        );
    };

    runRef.current = run;
    run();
    return () => {
      cancelled = true;
      runRef.current = () => {};
    };
  }, [incidentId]);

  const refresh = useCallback(() => {
    runRef.current();
  }, []);

  const hasCurrentSnapshot =
    Boolean(incidentId) && snapshot !== null && snapshot.incidentId === incidentId;

  return {
    events: hasCurrentSnapshot ? snapshot.events : [],
    loading,
    failed,
    stale: Boolean(failed && hasCurrentSnapshot),
    lastReceivedAt: hasCurrentSnapshot ? snapshot.lastReceivedAt : "",
    refresh,
  };
}

/**
 * One incident's stored timeline.
 *
 * The live feed is the API process's memory, so after a restart a past
 * incident showed no events at all (2026-11-13). Every event is now also
 * stored, and this reads them back when an incident is selected. Loaded once
 * per selection: the live feed covers anything that happens after.
 */
export function useStoredEvents(incidentId: string): LoopEvent[] {
  return useStoredEventsState(incidentId).events;
}

/** Stored and live events for one view: each line once, in time order. A
 *  stored line and its live copy share `seq` and `at`, so they collapse. */
export function mergeEvents(...lists: LoopEvent[][]): LoopEvent[] {
  const byKey = new Map<string, LoopEvent>();
  for (const list of lists) for (const event of list) byKey.set(eventKey(event), event);
  return [...byKey.values()].sort(byTime);
}

/**
 * Run `attempt` until it first succeeds, then stop.
 *
 * ADDED 2026-11-05 after watching the console come up against an API that
 * was not serving yet. `load once` had no notion of the load FAILING: the
 * hooks below write `if (data) setX(data)`, so a failed fetch silently did
 * nothing and nothing ever tried again. Opening the console before the API
 * was ready therefore left it showing an empty system - no fleet metrics,
 * and an incident list reading "has run no loop yet" - while the API held
 * 82 incidents. The dependencies panel recovered on its own because it is
 * on a 5s interval; these two never did, until the page was reloaded.
 *
 * `make up` starts the console and the API together and the API waits for
 * Postgres, so losing that race is ordinary rather than exotic.
 *
 * This is NOT polling, and the distinction is the one this module's header
 * draws. It retries only until the first success and then never runs again,
 * so the steady-state behaviour - load once, refresh when the caller says
 * something happened - is exactly as before.
 */
function useLoadUntilReady(attempt: () => Promise<boolean>): void {
  useEffect(() => {
    let cancelled = false;
    let timer: ReturnType<typeof setTimeout> | null = null;

    const again = (): void => {
      if (!cancelled) timer = setTimeout(run, RECONNECT_MS);
    };

    // TWO HANDLERS, NOT ONE. `api.GET` REJECTS when the server is not
    // answering - the browser console shows `TypeError: Failed to fetch`
    // thrown straight out of it - so a single `.then` never runs and no
    // retry is ever scheduled. The first version of this fix had exactly
    // that bug and passed its unit test, because the test mocked failure as
    // a resolved `{data: undefined}`, which is not what a dead server does.
    function run(): void {
      if (cancelled) return;
      attempt().then((ok) => {
        if (!ok) again();
      }, again);
    }

    run();
    return () => {
      cancelled = true;
      if (timer) clearTimeout(timer);
    };
  }, [attempt]);
}

/** Incident list plus the selected incident's full detail. */
export function useIncidents(selectedId: string, appId?: string): {
  incidents: Incident[];
  /** False until the first list arrives: `[]` before then means "not yet
   *  known", not "none". Stays false while the API is unreachable. */
  loaded: boolean;
  loading: boolean;
  error: string;
  stale: boolean;
  lastReceivedAt: string;
  selected: Incident | null;
  detailError: string;
  refresh: () => void;
} {
  const [incidents, setIncidents] = useState<Incident[]>([]);
  const [loaded, setLoaded] = useState(false);
  const [error, setError] = useState("");
  const [lastReceivedAt, setLastReceivedAt] = useState("");
  const [selected, setSelected] = useState<Incident | null>(null);
  const [detailError, setDetailError] = useState("");
  const currentId = useRef(selectedId);
  currentId.current = selectedId;
  const currentAppRef = useRef(appId);
  currentAppRef.current = appId;
  const prevAppRef = useRef(appId);
  const listSeqRef = useRef(0);
  const loadSeq = useRef(0);

  useEffect(() => {
    if (prevAppRef.current !== appId) {
      prevAppRef.current = appId;
      setIncidents([]);
      setLoaded(false);
      setError("");
      setLastReceivedAt("");
    }
  }, [appId]);

  const load = useCallback(async () => {
    const seq = ++listSeqRef.current;
    const requestedApp = appId;
    // try/catch, not just a falsy check: `refresh()` also calls this, and an
    // unhandled rejection there is how a transient blip became a permanently
    // empty incident list.
    const unreachable = "Cannot reach the Kavach control plane to load incidents.";
    try {
      const { data, error: err } = requestedApp
        ? await api.GET("/v1/incidents", {
            params: { query: { app_id: requestedApp } },
          })
        : await api.GET("/v1/incidents");
      if (seq !== listSeqRef.current || currentAppRef.current !== requestedApp) {
        return false;
      }
      if (err || !data) {
        setError(unreachable);
        return false;
      }
      setIncidents(data as Incident[]);
      setLoaded(true);
      setError("");
      setLastReceivedAt(new Date().toISOString());
      return true;
    } catch {
      if (seq === listSeqRef.current && currentAppRef.current === requestedApp) {
        setError(unreachable);
      }
      return false;
    }
  }, [appId]);

  const loadOne = useCallback(async (id: string) => {
    const seq = ++loadSeq.current;
    if (!id) {
      setSelected(null);
      setDetailError("");
      return;
    }
    try {
      const { data, error: err } = await api.GET("/v1/incidents/{incident_id}", {
        params: { path: { incident_id: id } },
      });
      if (currentId.current !== id || loadSeq.current !== seq) return;
      if (err || !data) {
        setDetailError(`Could not load details for ${id}.`);
        return;
      }
      setDetailError("");
      setSelected(data);
    } catch {
      // Keep whatever is on screen for the SAME incident. Switching IDs clears
      // stale selection immediately before fetching.
      if (currentId.current === id && loadSeq.current === seq) {
        setDetailError(`Cannot reach the Kavach control plane for ${id}.`);
      }
    }
  }, []);

  useLoadUntilReady(load);

  useEffect(() => {
    setSelected((prev) => (prev?.incident_id === selectedId ? prev : null));
    setDetailError("");
    void loadOne(selectedId);
  }, [selectedId, loadOne]);

  const refresh = useCallback(() => {
    void load();
    void loadOne(currentId.current);
  }, [load, loadOne]);

  return {
    incidents,
    loaded,
    loading: !loaded && !error,
    error,
    stale: Boolean(error && loaded),
    lastReceivedAt,
    selected,
    detailError,
    refresh,
  };
}

/**
 * Operating mode and fleet metrics.
 *
 * Both are cheap and change rarely, so they load once and refresh when the
 * caller says something happened. Polling them would be noise.
 */
export function useSafetyState(): {
  mode: ModeState | null;
  metrics: FleetMetrics | null;
  setMode: (next: ModeState) => void;
  refresh: () => void;
} {
  const [mode, setModeState] = useState<ModeState | null>(null);
  const [metrics, setMetrics] = useState<FleetMetrics | null>(null);

  const load = useCallback(async () => {
    let m, f;
    try {
      [m, f] = await Promise.all([
        api.GET("/v1/mode"),
        api.GET("/v1/metrics"),
      ]);
    } catch {
      return false;
    }
    if (m.data) setModeState(m.data);
    if (f.data) setMetrics(f.data);
    // Both, not either: a half-loaded panel is the state this retry exists
    // to leave behind, and the two come from one API.
    return Boolean(m.data && f.data);
  }, []);

  useLoadUntilReady(load);

  return {
    mode,
    metrics,
    setMode: setModeState,
    refresh: () => void load(),
  };
}

/**
 * Registered target apps (`GET /v1/apps`), concurrent polling, and runtime registration.
 */
export function useApps(): {
  apps: TargetApp[];
  loaded: boolean;
  error: string;
  stale: boolean;
  lastReceivedAt: string;
  polling: boolean;
  pollError: string;
  refresh: () => void;
  pollAll: () => Promise<AppHealth[] | null>;
  pollApp: (appId: string) => Promise<AppHealth | null>;
  registerApp: (
    payload: AppCreate,
  ) => Promise<{ app: TargetApp | null; error: string }>;
} {
  const [apps, setApps] = useState<TargetApp[]>([]);
  const [loaded, setLoaded] = useState(false);
  const [error, setError] = useState("");
  const [lastReceivedAt, setLastReceivedAt] = useState("");
  const [polling, setPolling] = useState(false);
  const [pollError, setPollError] = useState("");
  const inFlight = useRef(false);

  const load = useCallback(async () => {
    if (inFlight.current) return;
    inFlight.current = true;
    try {
      const { data, error: err } = await api.GET("/v1/apps");
      if (!err && Array.isArray(data)) {
        setApps(data);
        setLoaded(true);
        setError("");
        setLastReceivedAt(new Date().toISOString());
      } else if (err) {
        setError("Could not refresh registered target apps.");
      }
    } catch {
      setError("Could not reach the Kavach control plane for target inventory.");
    } finally {
      inFlight.current = false;
    }
  }, []);

  useEffect(() => {
    void load();
    const id = setInterval(() => void load(), 10_000);
    return () => clearInterval(id);
  }, [load]);

  const pollAll = useCallback(async (): Promise<AppHealth[] | null> => {
    setPolling(true);
    setPollError("");
    try {
      const { data, error: err } = await api.POST("/v1/monitor/poll");
      if (err || !data) {
        setPollError("Could not poll registered target apps.");
        return null;
      }
      await load();
      return data;
    } catch {
      setPollError("Could not poll registered target apps.");
      return null;
    } finally {
      setPolling(false);
    }
  }, [load]);

  const pollApp = useCallback(
    async (appId: string): Promise<AppHealth | null> => {
      setPolling(true);
      setPollError("");
      try {
        const { data, error: err } = await api.POST("/v1/apps/{app_id}/poll", {
          params: { path: { app_id: appId } },
        });
        if (err || !data) {
          setPollError(`Could not poll ${appId}.`);
          return null;
        }
        await load();
        return data;
      } catch {
        setPollError(`Could not poll ${appId}.`);
        return null;
      } finally {
        setPolling(false);
      }
    },
    [load],
  );

  const registerApp = useCallback(
    async (
      payload: AppCreate,
    ): Promise<{ app: TargetApp | null; error: string }> => {
      try {
        const { data, error: err, response } = await api.POST("/v1/apps", {
          body: payload,
        });
        if (err || !data) {
          const rawDetail =
            typeof err === "object" && err !== null && "detail" in err
              ? (err as { detail?: unknown }).detail
              : undefined;
          const detail =
            typeof rawDetail === "string"
              ? rawDetail
              : Array.isArray(rawDetail)
                ? rawDetail
                    .map((item) =>
                      typeof item === "object" && item !== null && "msg" in item
                        ? String((item as { msg: unknown }).msg)
                        : "",
                    )
                    .filter(Boolean)
                    .join("; ")
                : response?.status === 409
                  ? `App ${payload.app_id} is already registered.`
                  : "Could not register app.";
          return { app: null, error: detail || "Could not register app." };
        }
        await load();
        return { app: data, error: "" };
      } catch {
        return { app: null, error: "Could not reach control plane." };
      }
    },
    [load],
  );

  return {
    apps,
    loaded,
    error,
    stale: Boolean(error && loaded),
    lastReceivedAt,
    polling,
    pollError,
    refresh: () => void load(),
    pollAll,
    pollApp,
    registerApp,
  };
}
