import { useCallback, useEffect, useMemo, useState } from "react";
import "./App.css";

const API_BASE_URL =
  import.meta.env.VITE_API_BASE_URL?.replace(/\/$/, "") || "http://localhost:4000";

const INITIAL_SUMMARY = { liked: [], disliked: [] };

function App() {
  const [jobs, setJobs] = useState([]);
  const [remaining, setRemaining] = useState(0);
  const [summary, setSummary] = useState(INITIAL_SUMMARY);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(null);
  const [statusMessage, setStatusMessage] = useState("");
  const [isSwiping, setIsSwiping] = useState(false);
  const currentJob = useMemo(() => jobs[0] ?? null, [jobs]);

  const fetchJobs = useCallback(async () => {
    setLoading(true);
    setError(null);
    try {
      const response = await fetch(`${API_BASE_URL}/api/jobs?limit=5`);
      if (!response.ok) {
        throw new Error("Unable to load jobs.");
      }
      const data = await response.json();
      setJobs(data.jobs ?? []);
      setRemaining(data.remaining ?? 0);
    } catch (err) {
      setError(err.message || "Unable to load jobs.");
    } finally {
      setLoading(false);
    }
  }, [API_BASE_URL]);

  const fetchSummary = useCallback(async () => {
    try {
      const response = await fetch(`${API_BASE_URL}/api/swipes`);
      if (!response.ok) {
        throw new Error("Unable to load swipe summary.");
      }
      const data = await response.json();
      setSummary({
        liked: data.liked ?? [],
        disliked: data.disliked ?? []
      });
    } catch (err) {
      console.warn(err);
    }
  }, [API_BASE_URL]);

  useEffect(() => {
    fetchJobs();
    fetchSummary();
  }, [fetchJobs, fetchSummary]);

  const handleSwipe = useCallback(
    async (direction) => {
      if (!currentJob || isSwiping) {
        return;
      }

      setIsSwiping(true);
      setStatusMessage("");
      setError(null);

      const jobToSwipe = currentJob;
      const previousJobs = jobs;
      const previousRemaining = remaining;

      setJobs((prev) => prev.slice(1));
      setRemaining((prev) => (prev > 0 ? prev - 1 : 0));

      try {
        const response = await fetch(`${API_BASE_URL}/api/swipes`, {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({ jobId: jobToSwipe.id, direction })
        });

        if (!response.ok) {
          const payload = await response.json().catch(() => ({}));
          throw new Error(payload.error || "Unable to record swipe.");
        }

        const data = await response.json();
        setSummary({
          liked: data.summary?.liked ?? [],
          disliked: data.summary?.disliked ?? []
        });
        setStatusMessage(
          direction === "like" ? "Saved to Likes!" : "Passed on this job."
        );

        if (previousJobs.length <= 1) {
          await fetchJobs();
        }
      } catch (err) {
        setJobs((prev) => [jobToSwipe, ...prev]);
        setRemaining(previousRemaining);
        setError(err.message || "Unable to record swipe.");
      } finally {
        setIsSwiping(false);
      }
    },
    [API_BASE_URL, currentJob, fetchJobs, isSwiping, jobs, remaining]
  );

  const handleRefresh = useCallback(() => {
    fetchJobs();
  }, [fetchJobs]);

  const handleReset = useCallback(async () => {
    try {
      const response = await fetch(`${API_BASE_URL}/api/swipes`, {
        method: "DELETE"
      });
      if (!response.ok) {
        throw new Error("Unable to reset swipes.");
      }
      const data = await response.json();
      setSummary({
        liked: data.summary?.liked ?? [],
        disliked: data.summary?.disliked ?? []
      });
      setStatusMessage("Swipe history cleared.");
      await fetchJobs();
    } catch (err) {
      setError(err.message || "Unable to reset swipes.");
    }
  }, [API_BASE_URL, fetchJobs]);

  return (
    <div className="app">
      <header className="app__header">
        <div>
          <p className="app__eyebrow">Find your next role</p>
          <h1>Job Swipe</h1>
          <p className="app__subtitle">
            Swipe right to like a role, left to pass. Keep exploring until you
            find a perfect match.
          </p>
        </div>
        <div className="app__header-actions">
          <button className="button button--secondary" onClick={handleRefresh} disabled={loading}>
            Refresh Jobs
          </button>
          <button className="button button--ghost" onClick={handleReset}>
            Reset Swipes
          </button>
        </div>
      </header>

      <main className="app__layout">
        <section className="swipe-panel">
          <div className="card-area">
            {error && (
              <div className="alert alert--error">
                <strong>Something went wrong.</strong>
                <span>{error}</span>
              </div>
            )}

            {loading && jobs.length === 0 ? (
              <div className="card-placeholder">
                <div className="spinner" aria-hidden />
                <p>Loading opportunities...</p>
              </div>
            ) : currentJob ? (
              <JobCard job={currentJob} />
            ) : (
              <div className="card-placeholder">
                <p>No more jobs in the queue.</p>
                <p>Try refreshing to pull in new roles.</p>
              </div>
            )}
          </div>

          <div className="swipe-actions">
            <button
              className="button button--skip"
              onClick={() => handleSwipe("dislike")}
              disabled={!currentJob || isSwiping}
            >
              Pass
            </button>
            <button
              className="button button--like"
              onClick={() => handleSwipe("like")}
              disabled={!currentJob || isSwiping}
            >
              Like
            </button>
          </div>

          <p className="status-text">
            {statusMessage ||
              (remaining > 0
                ? `There are ${remaining} more roles waiting.`
                : "You are all caught up.")}
          </p>
        </section>

        <aside className="summary-panel">
          <SummaryList title="Liked" jobs={summary.liked} emptyLabel="Your likes appear here." />
          <SummaryList
            title="Passed"
            jobs={summary.disliked}
            emptyLabel="Jobs you skip will show up here."
          />
        </aside>
      </main>
    </div>
  );
}

function JobCard({ job }) {
  return (
    <article className="job-card">
      <header className="job-card__header">
        <h2>{job.title}</h2>
        <p className="job-card__company">{job.company}</p>
        <p className="job-card__meta">
          <span>{job.location}</span>
          <span>{job.experience}</span>
        </p>
        <p className="job-card__salary">{job.salary}</p>
      </header>
      <p className="job-card__description">{job.description}</p>
      <div className="job-card__tags">
        {job.tags?.map((tag) => (
          <span key={tag} className="job-card__tag">
            {tag}
          </span>
        ))}
      </div>
    </article>
  );
}

function SummaryList({ title, jobs, emptyLabel }) {
  return (
    <div className="summary">
      <div className="summary__header">
        <h3>{title}</h3>
        <span className="summary__count">{jobs.length}</span>
      </div>
      {jobs.length === 0 ? (
        <p className="summary__empty">{emptyLabel}</p>
      ) : (
        <ul className="summary__list">
          {jobs.map((job) => (
            <li key={job.id}>
              <p className="summary__job-title">{job.title}</p>
              <p className="summary__job-meta">
                {job.company} - {job.location}
              </p>
            </li>
          ))}
        </ul>
      )}
    </div>
  );
}

export default App;
