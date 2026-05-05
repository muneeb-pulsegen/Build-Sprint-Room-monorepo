import { useEffect, useState } from "react";
import "./App.css";

type WeatherForecast = {
  date: string;
  temperatureC: number;
  temperatureF: number;
  summary: string;
};

type LoadState =
  | { status: "loading" }
  | { status: "ready"; forecasts: WeatherForecast[] }
  | { status: "error"; message: string };

const formatter = new Intl.DateTimeFormat("en", {
  month: "short",
  day: "numeric"
});

function App() {
  const [loadState, setLoadState] = useState<LoadState>({ status: "loading" });

  useEffect(() => {
    let ignore = false;

    async function loadForecasts() {
      try {
        const response = await fetch("/api/weather");

        if (!response.ok) {
          throw new Error(`API returned ${response.status}`);
        }

        const forecasts = (await response.json()) as WeatherForecast[];

        if (!ignore) {
          setLoadState({ status: "ready", forecasts });
        }
      } catch (error) {
        if (!ignore) {
          setLoadState({
            status: "error",
            message: error instanceof Error ? error.message : "Unknown error"
          });
        }
      }
    }

    void loadForecasts();

    return () => {
      ignore = true;
    };
  }, []);

  return (
    <main className="app-shell">
      <section className="intro-panel">
        <p className="eyebrow">Full-stack starter</p>
        <h1>.NET API, React client, one tidy repo.</h1>
        <p className="lede">
          A minimal ASP.NET Core backend paired with a TypeScript React frontend,
          ready for local development and GitHub.
        </p>
        <div className="status-row">
          <span>ASP.NET Core 8</span>
          <span>React 19</span>
          <span>Vite 7</span>
        </div>
      </section>

      <section className="forecast-panel" aria-labelledby="forecast-heading">
        <div className="panel-header">
          <p className="eyebrow">Live API check</p>
          <h2 id="forecast-heading">Weather forecast</h2>
        </div>

        {loadState.status === "loading" ? (
          <p className="muted">Loading forecast from the .NET API...</p>
        ) : loadState.status === "error" ? (
          <p className="error">
            Start the API with <code>dotnet run</code> in <code>server/</code>,
            then refresh. Details: {loadState.message}
          </p>
        ) : (
          <div className="forecast-grid">
            {loadState.forecasts.map((forecast) => (
              <article className="forecast-card" key={forecast.date}>
                <span>{formatter.format(new Date(forecast.date))}</span>
                <strong>{forecast.temperatureC}C</strong>
                <small>{forecast.summary}</small>
              </article>
            ))}
          </div>
        )}
      </section>
    </main>
  );
}

export default App;

