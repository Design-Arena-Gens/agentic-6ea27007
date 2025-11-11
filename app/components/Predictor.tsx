'use client';

import { useCallback, useEffect, useMemo, useState } from "react";
import { leagues, teams } from "@/data/teams";
import type { MatchPace, MatchType, PredictionPayload, PredictionResult } from "@/lib/prediction";

type PredictionStatus = "idle" | "loading" | "ready" | "error";

const matchTypeOptions: { label: string; value: MatchType; helper: string }[] = [
  { label: "League", value: "league", helper: "Domestic league fixture" },
  { label: "Cup", value: "cup", helper: "Knockout or cup tie" },
  { label: "Continental", value: "continental", helper: "Champions League, Europa, etc." }
];

const matchPaceOptions: { label: string; value: MatchPace; helper: string }[] = [
  { label: "Cagey", value: "cagey", helper: "Tactical, low-tempo game" },
  { label: "Balanced", value: "balanced", helper: "Average tempo" },
  { label: "Wide Open", value: "wide-open", helper: "High tempo & chance heavy" }
];

const defaultPayload: PredictionPayload = {
  homeTeamId: "mci",
  awayTeamId: "liv",
  matchType: "league",
  matchPace: "balanced",
  neutralVenue: false,
  homeMomentum: 0.64,
  awayMomentum: 0.61
};

function formatPercent(value: number, decimals = 1) {
  return `${(value * 100).toFixed(decimals)}%`;
}

function formatGoals(value: number) {
  return value.toFixed(2);
}

function formatScoreline(home: number, away: number) {
  return `${home}-${away}`;
}

export default function Predictor() {
  const [payload, setPayload] = useState<PredictionPayload>(defaultPayload);
  const [result, setResult] = useState<PredictionResult | null>(null);
  const [status, setStatus] = useState<PredictionStatus>("idle");
  const [error, setError] = useState<string | null>(null);
  const [lastUpdated, setLastUpdated] = useState<Date | null>(null);

  const handleChange = useCallback(
    <K extends keyof PredictionPayload>(key: K, value: PredictionPayload[K]) => {
      setPayload((prev) => ({ ...prev, [key]: value }));
    },
    []
  );

  useEffect(() => {
    let isMounted = true;
    const controller = new AbortController();

    async function runPrediction() {
      setStatus("loading");
      setError(null);
      try {
        const response = await fetch("/api/predict", {
          method: "POST",
          headers: {
            "Content-Type": "application/json"
          },
          body: JSON.stringify(payload),
          signal: controller.signal
        });

        if (!response.ok) {
          const data = await response.json();
          throw new Error(data.error ?? "Failed to compute prediction");
        }
        const data = (await response.json()) as PredictionResult;
        if (!isMounted) return;

        setResult(data);
        setStatus("ready");
        setLastUpdated(new Date());
      } catch (err) {
        if (!isMounted) return;
        if (err instanceof DOMException && err.name === "AbortError") return;
        setStatus("error");
        setError(err instanceof Error ? err.message : "Unexpected failure");
      }
    }

    runPrediction();

    return () => {
      isMounted = false;
      controller.abort();
    };
  }, [payload]);

  const topScoreRows = useMemo(() => {
    return result?.scoreProbabilities.slice(0, 6) ?? [];
  }, [result]);

  return (
    <section className="app-container">
      <div className="glass-panel" style={{ padding: "2.5rem", marginBottom: "2.5rem" }}>
        <header style={{ marginBottom: "2.25rem" }}>
          <p style={{ color: "rgba(216, 226, 255, 0.72)", letterSpacing: "0.18em", textTransform: "uppercase", fontSize: "0.75rem", marginBottom: "0.5rem" }}>
            Pitch Prophet v1.0
          </p>
          <h1 className="gradient-text" style={{ fontSize: "2.75rem", fontWeight: 700, margin: "0 0 0.75rem" }}>
            Elite Soccer Forecast Engine
          </h1>
          <p style={{ color: "rgba(228, 235, 255, 0.78)", maxWidth: "38rem", fontSize: "1.05rem" }}>
            Generate predictive analytics for any top-flight clash. Our hybrid model blends form-adjusted ratings with Poisson scoring distributions to surface likely outcomes, expected goals, and scoreline probabilities.
          </p>
        </header>

        <div
          style={{
            display: "grid",
            gap: "2rem",
            gridTemplateColumns: "repeat(auto-fit, minmax(280px, 1fr))",
            alignItems: "start"
          }}
        >
          <div>
            <FormCard payload={payload} onChange={handleChange} status={status} />
          </div>

          <div>
            <ResultCard status={status} result={result} error={error} lastUpdated={lastUpdated} />
          </div>
        </div>
      </div>

      <InsightPanel result={result} status={status} topScoreRows={topScoreRows} />
    </section>
  );
}

type FormCardProps = {
  payload: PredictionPayload;
  onChange: <K extends keyof PredictionPayload>(key: K, value: PredictionPayload[K]) => void;
  status: PredictionStatus;
};

function FormCard({ payload, onChange, status }: FormCardProps) {
  return (
    <div
      className="glass-panel"
      style={{
        padding: "1.75rem",
        borderRadius: "20px",
        border: "1px solid rgba(130, 160, 255, 0.18)",
        background: "rgba(8, 16, 35, 0.7)"
      }}
    >
      <h2 style={{ fontSize: "1.35rem", marginTop: 0, marginBottom: "1.5rem", fontWeight: 600 }}>
        Match Blueprint
      </h2>
      <div style={{ display: "grid", gap: "1.35rem" }}>
        <div>
          <label style={{ display: "block", fontSize: "0.85rem", color: "rgba(199,210,255,0.7)", marginBottom: "0.4rem" }}>
            Home Team
          </label>
          <select
            value={payload.homeTeamId}
            onChange={(event) => onChange("homeTeamId", event.target.value)}
            style={selectStyle}
            disabled={status === "loading"}
          >
            {leagues.map((league) => (
              <optgroup key={league} label={league}>
                {teams
                  .filter((team) => team.league === league)
                  .map((team) => (
                    <option key={team.id} value={team.id}>
                      {team.name}
                    </option>
                  ))}
              </optgroup>
            ))}
          </select>
        </div>

        <div>
          <label style={{ display: "block", fontSize: "0.85rem", color: "rgba(199,210,255,0.7)", marginBottom: "0.4rem" }}>
            Away Team
          </label>
          <select
            value={payload.awayTeamId}
            onChange={(event) => onChange("awayTeamId", event.target.value)}
            style={selectStyle}
            disabled={status === "loading"}
          >
            {leagues.map((league) => (
              <optgroup key={league} label={league}>
                {teams
                  .filter((team) => team.league === league)
                  .map((team) => (
                    <option key={team.id} value={team.id}>
                      {team.name}
                    </option>
                  ))}
              </optgroup>
            ))}
          </select>
        </div>

        <div>
          <label style={{ display: "block", fontSize: "0.85rem", color: "rgba(199,210,255,0.7)", marginBottom: "0.6rem" }}>
            Competition Context
          </label>
          <div style={{ display: "grid", gap: "0.6rem" }}>
            {matchTypeOptions.map((option) => {
              const isActive = payload.matchType === option.value;
              return (
                <button
                  key={option.value}
                  type="button"
                  onClick={() => onChange("matchType", option.value)}
                  style={{
                    ...pillButtonStyle,
                    borderColor: isActive ? "rgba(114, 179, 255, 0.9)" : "rgba(114, 140, 255, 0.25)",
                    background: isActive ? "rgba(50, 92, 235, 0.25)" : "rgba(14, 26, 52, 0.65)",
                    color: isActive ? "#f5f7ff" : "rgba(222,229,255,0.78)"
                  }}
                  disabled={status === "loading"}
                >
                  <span style={{ fontWeight: 600 }}>{option.label}</span>
                  <span style={{ fontSize: "0.75rem", fontWeight: 400, opacity: 0.7 }}>{option.helper}</span>
                </button>
              );
            })}
          </div>
        </div>

        <div>
          <label style={{ display: "block", fontSize: "0.85rem", color: "rgba(199,210,255,0.7)", marginBottom: "0.6rem" }}>
            Match Tempo
          </label>
          <div style={{ display: "grid", gap: "0.6rem", gridTemplateColumns: "repeat(3, minmax(0, 1fr))" }}>
            {matchPaceOptions.map((option) => {
              const isActive = payload.matchPace === option.value;
              return (
                <button
                  key={option.value}
                  type="button"
                  onClick={() => onChange("matchPace", option.value)}
                  style={{
                    ...pillButtonStyle,
                    borderColor: isActive ? "rgba(255, 209, 112, 0.72)" : "rgba(255, 209, 112, 0.18)",
                    background: isActive ? "rgba(255, 184, 64, 0.22)" : "rgba(33, 24, 12, 0.4)",
                    color: isActive ? "#fff7d6" : "rgba(246, 210, 144, 0.8)",
                    height: "100%",
                    justifyContent: "center",
                    textAlign: "center"
                  }}
                  disabled={status === "loading"}
                >
                  <span style={{ fontWeight: 600 }}>{option.label}</span>
                  <span style={{ fontSize: "0.7rem", opacity: 0.7 }}>{option.helper}</span>
                </button>
              );
            })}
          </div>
        </div>

        <div style={{ display: "flex", gap: "1rem", flexWrap: "wrap" }}>
          <Toggle
            label="Neutral Venue"
            description="Remove home-field advantage"
            active={payload.neutralVenue}
            onToggle={() => onChange("neutralVenue", !payload.neutralVenue)}
            disabled={status === "loading"}
          />
        </div>

        <div>
          <label style={{ display: "block", fontSize: "0.85rem", color: "rgba(199,210,255,0.7)", marginBottom: "0.4rem" }}>
            Home Momentum ({Math.round(payload.homeMomentum * 100)}%)
          </label>
          <input
            type="range"
            min={0}
            max={100}
            value={Math.round(payload.homeMomentum * 100)}
            onChange={(event) => onChange("homeMomentum", Number(event.target.value) / 100)}
            style={sliderStyle("#5bb1ff")}
            disabled={status === "loading"}
          />
        </div>

        <div>
          <label style={{ display: "block", fontSize: "0.85rem", color: "rgba(199,210,255,0.7)", marginBottom: "0.4rem" }}>
            Away Momentum ({Math.round(payload.awayMomentum * 100)}%)
          </label>
          <input
            type="range"
            min={0}
            max={100}
            value={Math.round(payload.awayMomentum * 100)}
            onChange={(event) => onChange("awayMomentum", Number(event.target.value) / 100)}
            style={sliderStyle("#ff8abd")}
            disabled={status === "loading"}
          />
        </div>
      </div>
    </div>
  );
}

type ToggleProps = {
  label: string;
  description: string;
  active: boolean;
  disabled?: boolean;
  onToggle: () => void;
};

function Toggle({ label, description, active, disabled, onToggle }: ToggleProps) {
  return (
    <button
      type="button"
      onClick={onToggle}
      disabled={disabled}
      style={{
        borderRadius: "16px",
        border: `1px solid ${active ? "rgba(98, 255, 203, 0.8)" : "rgba(120, 140, 160, 0.5)"}`,
        background: active ? "rgba(30, 84, 68, 0.65)" : "rgba(9, 14, 27, 0.65)",
        color: active ? "rgba(196, 255, 236, 0.95)" : "rgba(200, 215, 255, 0.8)",
        padding: "0.85rem 1.15rem",
        textAlign: "left",
        flex: "1 1 200px",
        transition: "border 0.3s ease, background 0.3s ease"
      }}
    >
      <div style={{ fontWeight: 600, fontSize: "0.95rem", marginBottom: "0.3rem" }}>{label}</div>
      <div style={{ fontSize: "0.75rem", opacity: 0.68 }}>{description}</div>
    </button>
  );
}

type ResultCardProps = {
  status: PredictionStatus;
  result: PredictionResult | null;
  error: string | null;
  lastUpdated: Date | null;
};

function ResultCard({ status, result, error, lastUpdated }: ResultCardProps) {
  if (status === "error") {
    return (
      <div className="glass-panel" style={resultCardStyle}>
        <h2 style={resultTitleStyle}>Prediction Output</h2>
        <div style={errorStateStyle}>{error ?? "Unable to generate prediction"}</div>
      </div>
    );
  }

  return (
    <div className="glass-panel" style={resultCardStyle}>
      <h2 style={resultTitleStyle}>Prediction Output</h2>
      <div style={{ display: "flex", justifyContent: "space-between", alignItems: "baseline", gap: "1.5rem", marginBottom: "1.35rem" }}>
        <div>
          <div style={{ fontSize: "1rem", opacity: 0.72 }}>Projected Result</div>
          <div style={{ fontSize: "1.55rem", fontWeight: 600, marginTop: "0.35rem" }}>
            {status === "loading" || !result
              ? "Simulating..."
              : `${result.homeTeam.shortName} ${result.topScoreline.homeGoals} - ${result.topScoreline.awayGoals} ${result.awayTeam.shortName}`}
          </div>
        </div>
        <ConfidenceBadge confidence={result?.confidenceIndex ?? 32} loading={status === "loading"} />
      </div>

      <div style={{ display: "grid", gap: "1rem", gridTemplateColumns: "repeat(auto-fit, minmax(160px, 1fr))", marginBottom: "1.5rem" }}>
        <Metric
          label="Home Win"
          value={status === "loading" || !result ? undefined : formatPercent(result.outcomeProbabilities.homeWin)}
          accent="#7ad6ff"
        />
        <Metric
          label="Draw"
          value={status === "loading" || !result ? undefined : formatPercent(result.outcomeProbabilities.draw)}
          accent="#ffe27a"
        />
        <Metric
          label="Away Win"
          value={status === "loading" || !result ? undefined : formatPercent(result.outcomeProbabilities.awayWin)}
          accent="#ff9dce"
        />
        <Metric
          label="Over 2.5 Goals"
          value={status === "loading" || !result ? undefined : formatPercent(result.goalMetrics.over25)}
          accent="#a2ff9e"
        />
      </div>

      <div style={{ marginBottom: "1.5rem" }}>
        <OutcomeProgress status={status} result={result} />
      </div>

      <div style={{ borderRadius: "16px", padding: "1.1rem 1.25rem", background: "rgba(15, 25, 50, 0.75)", border: "1px solid rgba(120, 140, 255, 0.15)" }}>
        <div style={{ fontSize: "0.82rem", letterSpacing: "0.18em", textTransform: "uppercase", opacity: 0.65, marginBottom: "0.4rem" }}>
          Model Take
        </div>
        <p style={{ margin: 0, fontSize: "0.98rem", lineHeight: 1.5, color: "rgba(228,235,255,0.82)" }}>
          {status === "loading" || !result ? "Crunching data..." : result.narrative}
        </p>
      </div>

      <footer style={{ marginTop: "1.4rem", fontSize: "0.75rem", opacity: 0.55 }}>
        {lastUpdated ? `Last simulated ${lastUpdated.toLocaleTimeString()}` : "Awaiting initial simulation..."}
      </footer>
    </div>
  );
}

type MetricProps = {
  label: string;
  value?: string;
  accent: string;
};

function Metric({ label, value, accent }: MetricProps) {
  return (
    <div
      style={{
        borderRadius: "14px",
        padding: "1rem 1.1rem",
        background: "rgba(12, 20, 41, 0.7)",
        border: `1px solid ${accent}33`,
        minHeight: "88px",
        display: "flex",
        flexDirection: "column",
        justifyContent: "center"
      }}
    >
      <span style={{ fontSize: "0.82rem", opacity: 0.65, marginBottom: "0.32rem" }}>{label}</span>
      <span style={{ fontSize: "1.25rem", fontWeight: 600, color: value ? accent : "rgba(160,180,210,0.6)" }}>
        {value ?? "— —"}
      </span>
    </div>
  );
}

type ConfidenceBadgeProps = {
  confidence: number;
  loading: boolean;
};

function ConfidenceBadge({ confidence, loading }: ConfidenceBadgeProps) {
  const displayValue = loading ? "••" : `${confidence.toFixed(0)}%`;
  const tier = confidence >= 70 ? "High" : confidence >= 55 ? "Moderate" : "Speculative";
  const background =
    confidence >= 70 ? "rgba(46, 178, 148, 0.2)" : confidence >= 55 ? "rgba(255, 205, 97, 0.18)" : "rgba(120, 130, 170, 0.22)";
  const border =
    confidence >= 70 ? "rgba(74, 255, 194, 0.5)" : confidence >= 55 ? "rgba(255, 210, 120, 0.4)" : "rgba(160, 180, 215, 0.35)";

  return (
    <div
      style={{
        borderRadius: "14px",
        padding: "0.6rem 1rem",
        background,
        border: `1px solid ${border}`,
        display: "flex",
        flexDirection: "column",
        alignItems: "flex-end",
        minWidth: "120px"
      }}
    >
      <span style={{ fontSize: "0.65rem", letterSpacing: "0.18em", textTransform: "uppercase", opacity: 0.6 }}>Confidence</span>
      <span style={{ fontSize: "1.35rem", fontWeight: 700 }}>{displayValue}</span>
      <span style={{ fontSize: "0.75rem", opacity: 0.75 }}>{loading ? "Calibrating..." : tier}</span>
    </div>
  );
}

type OutcomeProgressProps = {
  status: PredictionStatus;
  result: PredictionResult | null;
};

function OutcomeProgress({ status, result }: OutcomeProgressProps) {
  if (status !== "ready" || !result) {
    return (
      <div style={{ height: "16px", width: "100%", borderRadius: "999px", background: "rgba(20,30,55,0.8)", overflow: "hidden" }}>
        <div style={{ width: "35%", height: "100%", background: "linear-gradient(90deg, rgba(70,90,140,0.4), rgba(40,60,120,0.65))", animation: "pulse 1.4s infinite alternate" }} />
        <style jsx>{`
          @keyframes pulse {
            from {
              opacity: 0.4;
            }
            to {
              opacity: 0.9;
            }
          }
        `}</style>
      </div>
    );
  }

  const { homeWin, draw, awayWin } = result.outcomeProbabilities;
  const total = homeWin + draw + awayWin;
  const homePct = (homeWin / total) * 100;
  const drawPct = (draw / total) * 100;
  const awayPct = (awayWin / total) * 100;

  return (
    <div>
      <div style={{ height: "16px", width: "100%", borderRadius: "999px", background: "rgba(20,30,55,0.8)", display: "flex", overflow: "hidden" }}>
        <div style={{ width: `${homePct}%`, background: "linear-gradient(90deg, rgba(114,175,255,0.9), rgba(80,130,255,0.8))" }} />
        <div style={{ width: `${drawPct}%`, background: "linear-gradient(90deg, rgba(255,222,120,0.9), rgba(255,184,74,0.8))" }} />
        <div style={{ width: `${awayPct}%`, background: "linear-gradient(90deg, rgba(255,160,210,0.9), rgba(255,112,178,0.8))" }} />
      </div>
      <div style={{ marginTop: "0.6rem", display: "flex", justifyContent: "space-between", fontSize: "0.78rem", opacity: 0.65 }}>
        <span>{result.homeTeam.shortName}</span>
        <span>Draw {formatPercent(result.outcomeProbabilities.draw)}</span>
        <span>{result.awayTeam.shortName}</span>
      </div>
    </div>
  );
}

type InsightPanelProps = {
  result: PredictionResult | null;
  status: PredictionStatus;
  topScoreRows: PredictionResult["scoreProbabilities"];
};

function InsightPanel({ result, status, topScoreRows }: InsightPanelProps) {
  return (
    <div
      className="glass-panel"
      style={{
        padding: "2.25rem",
        borderRadius: "24px",
        border: "1px solid rgba(90, 104, 210, 0.18)",
        background: "rgba(8, 14, 30, 0.76)",
        marginBottom: "2rem"
      }}
    >
      <h2 style={{ marginTop: 0, marginBottom: "1.5rem", fontSize: "1.35rem", fontWeight: 600 }}>Deeper Insight</h2>
      <div style={{ display: "grid", gap: "1.5rem", gridTemplateColumns: "repeat(auto-fit, minmax(240px, 1fr))" }}>
        <div>
          <h3 style={subheadingStyle}>Expected Goals</h3>
          <ul style={metricListStyle}>
            <li>
              <span>Home xG</span>
              <span>{status === "loading" || !result ? "—" : formatGoals(result.goalMetrics.expectedHomeGoals)}</span>
            </li>
            <li>
              <span>Away xG</span>
              <span>{status === "loading" || !result ? "—" : formatGoals(result.goalMetrics.expectedAwayGoals)}</span>
            </li>
            <li>
              <span>Total xG</span>
              <span>{status === "loading" || !result ? "—" : formatGoals(result.goalMetrics.expectedTotalGoals)}</span>
            </li>
          </ul>
        </div>

        <div>
          <h3 style={subheadingStyle}>Defensive Outlook</h3>
          <ul style={metricListStyle}>
            <li>
              <span>Home Clean Sheet</span>
              <span>{status === "loading" || !result ? "—" : formatPercent(result.goalMetrics.cleanSheetHome)}</span>
            </li>
            <li>
              <span>Away Clean Sheet</span>
              <span>{status === "loading" || !result ? "—" : formatPercent(result.goalMetrics.cleanSheetAway)}</span>
            </li>
            <li>
              <span>BTTS</span>
              <span>{status === "loading" || !result ? "—" : formatPercent(result.goalMetrics.bothTeamsScore)}</span>
            </li>
          </ul>
        </div>

        <div>
          <h3 style={subheadingStyle}>Scoreline Lens</h3>
          <div style={{ borderRadius: "16px", border: "1px solid rgba(109, 120, 210, 0.2)", background: "rgba(12, 18, 36, 0.8)" }}>
            <table style={{ width: "100%", borderCollapse: "collapse", fontSize: "0.85rem" }}>
              <thead>
                <tr style={{ textAlign: "left", color: "rgba(200,210,255,0.7)", fontSize: "0.78rem" }}>
                  <th style={{ padding: "0.65rem 1rem" }}>Score</th>
                  <th style={{ padding: "0.65rem 1rem" }}>Probability</th>
                </tr>
              </thead>
              <tbody>
                {status === "loading" || !result
                  ? Array.from({ length: 5 }, (_, index) => (
                      <tr key={index} style={{ borderTop: "1px solid rgba(70,80,120,0.2)" }}>
                        <td style={{ padding: "0.65rem 1rem" }}>—</td>
                        <td style={{ padding: "0.65rem 1rem" }}>—</td>
                      </tr>
                    ))
                  : topScoreRows.map((score) => (
                      <tr key={`${score.homeGoals}-${score.awayGoals}`} style={{ borderTop: "1px solid rgba(70,80,120,0.2)" }}>
                        <td style={{ padding: "0.65rem 1rem", fontWeight: score === result.topScoreline ? 600 : 400 }}>
                          {formatScoreline(score.homeGoals, score.awayGoals)}
                        </td>
                        <td style={{ padding: "0.65rem 1rem", color: "rgba(150,220,255,0.9)" }}>
                          {formatPercent(score.probability)}
                        </td>
                      </tr>
                    ))}
              </tbody>
            </table>
          </div>
        </div>

        <div>
          <h3 style={subheadingStyle}>High Goal Totals</h3>
          <ul style={metricListStyle}>
            <li>
              <span>Over 3.5 Goals</span>
              <span>{status === "loading" || !result ? "—" : formatPercent(result.goalMetrics.over35)}</span>
            </li>
            <li>
              <span>Home 2+ Goals</span>
              <span>
                {status === "loading" || !result
                  ? "—"
                  : formatPercent(
                      result.scoreProbabilities
                        .filter((score) => score.homeGoals >= 2)
                        .reduce((acc, item) => acc + item.probability, 0)
                    )}
              </span>
            </li>
            <li>
              <span>Away 2+ Goals</span>
              <span>
                {status === "loading" || !result
                  ? "—"
                  : formatPercent(
                      result.scoreProbabilities
                        .filter((score) => score.awayGoals >= 2)
                        .reduce((acc, item) => acc + item.probability, 0)
                    )}
              </span>
            </li>
          </ul>
        </div>
      </div>
    </div>
  );
}

const selectStyle: React.CSSProperties = {
  width: "100%",
  padding: "0.9rem 0.85rem",
  borderRadius: "12px",
  border: "1px solid rgba(120, 144, 255, 0.35)",
  background: "rgba(10, 15, 32, 0.75)",
  color: "rgba(228,235,255,0.85)",
  fontSize: "0.95rem"
};

const pillButtonStyle: React.CSSProperties = {
  borderRadius: "14px",
  padding: "0.85rem 1rem",
  border: "1px solid rgba(90, 120, 255, 0.3)",
  background: "rgba(10, 16, 34, 0.75)",
  display: "flex",
  flexDirection: "column",
  alignItems: "flex-start",
  gap: "0.15rem",
  textAlign: "left",
  cursor: "pointer"
};

const sliderStyle = (color: string): React.CSSProperties => ({
  width: "100%",
  appearance: "none",
  height: "6px",
  borderRadius: "999px",
  background: "rgba(60, 80, 126, 0.6)",
  outline: "none",
  accentColor: color
});

const resultCardStyle: React.CSSProperties = {
  padding: "1.75rem",
  borderRadius: "20px",
  border: "1px solid rgba(140, 160, 255, 0.18)",
  background: "rgba(8, 14, 33, 0.72)",
  height: "100%"
};

const resultTitleStyle: React.CSSProperties = {
  fontSize: "1.35rem",
  marginTop: 0,
  marginBottom: "1.25rem",
  fontWeight: 600
};

const errorStateStyle: React.CSSProperties = {
  padding: "1.25rem",
  borderRadius: "16px",
  border: "1px solid rgba(255, 110, 130, 0.4)",
  background: "rgba(60, 20, 20, 0.55)",
  color: "rgba(255, 210, 210, 0.9)",
  fontSize: "0.95rem"
};

const subheadingStyle: React.CSSProperties = { fontSize: "1.05rem", marginBottom: "0.75rem", fontWeight: 600 };
const metricListStyle: React.CSSProperties = {
  listStyle: "none",
  padding: 0,
  margin: 0,
  display: "grid",
  gap: "0.55rem",
  fontSize: "0.88rem",
  color: "rgba(218,226,255,0.86)"
};
