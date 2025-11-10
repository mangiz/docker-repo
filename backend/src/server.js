const express = require("express");
const cors = require("cors");
const jobs = require("./data/jobs");

const PORT = process.env.PORT || 4000;

const app = express();

app.use(cors());
app.use(express.json());

// Persist swipe state in-memory for simplicity.
const swipeState = new Map();

const getJobWithStatus = (job) => ({
  ...job,
  status: swipeState.get(job.id) ?? null
});

app.get("/", (_req, res) => {
  res.json({
    message: "Job Swipe API is running"
  });
});

app.get("/api/jobs", (req, res) => {
  const limit = Number.parseInt(req.query.limit, 10);
  const unseenJobs = jobs.filter((job) => !swipeState.has(job.id));
  const result = Number.isNaN(limit) ? unseenJobs : unseenJobs.slice(0, limit);

  res.json({
    jobs: result.map(getJobWithStatus),
    remaining: unseenJobs.length
  });
});

app.get("/api/jobs/all", (_req, res) => {
  res.json({
    jobs: jobs.map(getJobWithStatus)
  });
});

app.post("/api/swipes", (req, res) => {
  const { jobId, direction } = req.body ?? {};

  if (typeof jobId !== "string" || !jobId.trim()) {
    return res.status(400).json({ error: "jobId is required" });
  }

  if (!["like", "dislike"].includes(direction)) {
    return res
      .status(400)
      .json({ error: "direction must be either 'like' or 'dislike'" });
  }

  const job = jobs.find((item) => item.id === jobId);

  if (!job) {
    return res.status(404).json({ error: `Job with id '${jobId}' not found` });
  }

  swipeState.set(jobId, direction);

  res.json({
    job: getJobWithStatus(job),
    summary: getSwipeSummary()
  });
});

app.delete("/api/swipes/:jobId", (req, res) => {
  const { jobId } = req.params;

  if (!swipeState.has(jobId)) {
    return res.status(404).json({ error: `No swipe recorded for '${jobId}'` });
  }

  swipeState.delete(jobId);

  res.json({
    message: `Swipe for '${jobId}' removed.`,
    summary: getSwipeSummary()
  });
});

app.delete("/api/swipes", (_req, res) => {
  swipeState.clear();

  res.json({
    message: "All swipes cleared.",
    summary: getSwipeSummary()
  });
});

app.get("/api/swipes", (_req, res) => {
  res.json(getSwipeSummary());
});

function getSwipeSummary() {
  const summary = {
    liked: [],
    disliked: []
  };

  swipeState.forEach((status, jobId) => {
    const job = jobs.find((item) => item.id === jobId);
    if (job) {
      summary[status === "like" ? "liked" : "disliked"].push(getJobWithStatus(job));
    }
  });

  return summary;
}

app.listen(PORT, () => {
  console.log(`Job Swipe API listening on http://localhost:${PORT}`);
});
