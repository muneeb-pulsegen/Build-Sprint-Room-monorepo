import { FormEvent, startTransition, useEffect, useState } from "react";
import "./App.css";

type TeamPost = {
  id: string;
  author: string;
  role: string;
  channel: string;
  priority: string;
  message: string;
  project: string;
  mood: string;
  postedAt: string;
  likes: number;
  replies: number;
};

type TeamPulseSummary = {
  totalPosts: number;
  criticalUpdates: number;
  activeBlockers: number;
  topContributors: { name: string; postCount: number }[];
};

type FeedState =
  | { status: "loading" }
  | { status: "ready"; posts: TeamPost[]; summary: TeamPulseSummary }
  | { status: "error"; message: string };

type ComposerState = {
  author: string;
  role: string;
  project: string;
  channel: string;
  priority: string;
  mood: string;
  message: string;
};

const channelOptions = ["All", "Strategy", "Shipping", "Blockers", "Wins", "People"];
const postChannels = channelOptions.filter((channel) => channel !== "All");
const priorityOptions = ["All", "Urgent", "High", "Normal"];
const postPriorities = priorityOptions.filter((priority) => priority !== "All");
const moodOptions = ["Focused", "Optimistic", "Stretched", "Energized", "Calm"];
const navItems = [
  { label: "Timeline", icon: "⌂" },
  { label: "Blockers", icon: "!" },
  { label: "Launches", icon: "+" },
  { label: "Wins", icon: "*" },
  { label: "People", icon: "@" }
];

const initialComposerState: ComposerState = {
  author: "Muneeb",
  role: "Founder",
  project: "Sprint Room",
  channel: "Shipping",
  priority: "Normal",
  mood: "Focused",
  message: ""
};

const relativeTime = new Intl.RelativeTimeFormat("en", { numeric: "auto" });

const fallbackPosts: TeamPost[] = [
  {
    id: "preview-1",
    author: "Maya Chen",
    role: "CEO",
    channel: "Strategy",
    priority: "High",
    message:
      "Closed the pilot with Northstar Health. We need a concise rollout checklist before tomorrow's onboarding call.",
    project: "Northstar Pilot",
    mood: "Focused",
    postedAt: new Date(Date.now() - 18 * 60 * 1000).toISOString(),
    likes: 14,
    replies: 5
  },
  {
    id: "preview-2",
    author: "Sofia Martinez",
    role: "Engineering",
    channel: "Blockers",
    priority: "Urgent",
    message:
      "Auth token refresh is failing after 30 minutes in staging. I have a patch path, but I need someone from backend to pair for 20 minutes.",
    project: "Auth Reliability",
    mood: "Stretched",
    postedAt: new Date(Date.now() - 60 * 60 * 1000).toISOString(),
    likes: 21,
    replies: 8
  },
  {
    id: "preview-3",
    author: "Nikhil Das",
    role: "Growth",
    channel: "Wins",
    priority: "High",
    message:
      "Weekly referral loop is up 18 percent since Friday. Biggest lift is coming from the founder update CTA we added after signup.",
    project: "Referral Engine",
    mood: "Energized",
    postedAt: new Date(Date.now() - 2 * 60 * 60 * 1000).toISOString(),
    likes: 17,
    replies: 4
  }
];

const fallbackSummary: TeamPulseSummary = {
  totalPosts: 5,
  criticalUpdates: 3,
  activeBlockers: 1,
  topContributors: [
    { name: "Maya Chen", postCount: 2 },
    { name: "Sofia Martinez", postCount: 1 },
    { name: "Nikhil Das", postCount: 1 }
  ]
};

function App() {
  const [feedState, setFeedState] = useState<FeedState>({ status: "loading" });
  const [composerState, setComposerState] = useState<ComposerState>(initialComposerState);
  const [activeChannel, setActiveChannel] = useState("All");
  const [activePriority, setActivePriority] = useState("All");
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [isPreviewMode, setIsPreviewMode] = useState(false);

  useEffect(() => {
    let ignore = false;

    async function loadFeed() {
      try {
        const query = new URLSearchParams();

        if (activeChannel !== "All") {
          query.set("channel", activeChannel);
        }

        if (activePriority !== "All") {
          query.set("priority", activePriority);
        }

        const feedPath = query.size > 0 ? `/api/feed?${query.toString()}` : "/api/feed";
        const [postsResponse, summaryResponse] = await Promise.all([
          fetch(feedPath),
          fetch("/api/summary")
        ]);

        if (!postsResponse.ok || !summaryResponse.ok) {
          throw new Error("Unable to load team pulse.");
        }

        const [posts, summary] = (await Promise.all([
          postsResponse.json(),
          summaryResponse.json()
        ])) as [TeamPost[], TeamPulseSummary];

        if (!ignore) {
          setIsPreviewMode(false);
          startTransition(() => {
            setFeedState({ status: "ready", posts, summary });
          });
        }
      } catch {
        if (!ignore) {
          const filteredFallbackPosts = fallbackPosts.filter(
            (post) =>
              (activeChannel === "All" || post.channel === activeChannel) &&
              (activePriority === "All" || post.priority === activePriority)
          );

          setIsPreviewMode(true);
          setFeedState({
            status: "ready",
            posts: filteredFallbackPosts,
            summary: fallbackSummary
          });
        }
      }
    }

    void loadFeed();

    return () => {
      ignore = true;
    };
  }, [activeChannel, activePriority]);

  async function handleSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setIsSubmitting(true);

    try {
      const response = await fetch("/api/posts", {
        method: "POST",
        headers: {
          "Content-Type": "application/json"
        },
        body: JSON.stringify(composerState)
      });

      if (!response.ok) {
        const payload = (await response.json()) as { message?: string };
        throw new Error(payload.message ?? "Unable to publish post.");
      }

      setComposerState((current) => ({
        ...current,
        message: ""
      }));

      setActiveChannel("All");
      setActivePriority("All");

      const [postsResponse, summaryResponse] = await Promise.all([
        fetch("/api/feed"),
        fetch("/api/summary")
      ]);

      if (!postsResponse.ok || !summaryResponse.ok) {
        throw new Error("Post published, but refresh failed.");
      }

      const [posts, summary] = (await Promise.all([
        postsResponse.json(),
        summaryResponse.json()
      ])) as [TeamPost[], TeamPulseSummary];

      setIsPreviewMode(false);
      startTransition(() => {
        setFeedState({ status: "ready", posts, summary });
      });
    } catch {
      const previewPost: TeamPost = {
        id: crypto.randomUUID(),
        author: composerState.author,
        role: composerState.role,
        channel: composerState.channel,
        priority: composerState.priority,
        message: composerState.message,
        project: composerState.project,
        mood: composerState.mood,
        postedAt: new Date().toISOString(),
        likes: 0,
        replies: 0
      };

      setIsPreviewMode(true);
      startTransition(() => {
        setFeedState((current) =>
          current.status === "ready"
            ? {
                status: "ready",
                posts: [previewPost, ...current.posts],
                summary: {
                  ...current.summary,
                  totalPosts: current.summary.totalPosts + 1
                }
              }
            : {
                status: "ready",
                posts: [previewPost, ...fallbackPosts],
                summary: {
                  ...fallbackSummary,
                  totalPosts: fallbackSummary.totalPosts + 1
                }
              }
        );
      });

      setComposerState((current) => ({
        ...current,
        message: ""
      }));
    } finally {
      setIsSubmitting(false);
    }
  }

  const readyState = feedState.status === "ready" ? feedState : null;
  const visiblePosts = readyState?.posts ?? [];
  const summary = readyState?.summary ?? fallbackSummary;
  const channelBreakdown = postChannels.map((channel) => ({
    channel,
    count: visiblePosts.filter((post) => post.channel === channel).length
  }));

  return (
    <main className="app-shell">
      <aside className="left-rail">
        <div className="brand-lockup">
          <div className="brand-mark">S</div>
          <div>
            <strong>Sprint Room</strong>
            <p>Internal pulse</p>
          </div>
        </div>

        <nav className="side-nav" aria-label="Primary">
          {navItems.map((item, index) => (
            <button
              className={index === 0 ? "nav-item active" : "nav-item"}
              key={item.label}
              type="button"
            >
              <span className="nav-icon">{item.icon}</span>
              <span>{item.label}</span>
            </button>
          ))}
        </nav>

        <div className="left-cta">
          <p>Team quiet hours are 2 to 5 PM. Urgent blockers still break through.</p>
          <button className="primary-cta" type="button">
            New internal post
          </button>
        </div>

        <div className="profile-chip">
          <div className="avatar avatar-small">{getInitials(composerState.author)}</div>
          <div>
            <strong>{composerState.author}</strong>
            <span>{composerState.role}</span>
          </div>
        </div>
      </aside>

      <section className="timeline-column">
        <header className="timeline-header">
          <div>
            <h1>Home</h1>
            <p>Startup team internal microblog</p>
          </div>
          {isPreviewMode ? <span className="status-pill">Preview mode</span> : null}
        </header>

        <form className="composer-card" onSubmit={handleSubmit}>
          <div className="composer-top">
            <div className="avatar">{getInitials(composerState.author)}</div>
            <div className="composer-main">
              <textarea
                className="composer-textarea"
                rows={3}
                value={composerState.message}
                onChange={(event) =>
                  setComposerState({ ...composerState, message: event.target.value })
                }
                placeholder="Share a product update, blocker, or win with the team"
              />

              <div className="composer-fields">
                <label>
                  <span>Name</span>
                  <input
                    value={composerState.author}
                    onChange={(event) =>
                      setComposerState({ ...composerState, author: event.target.value })
                    }
                  />
                </label>
                <label>
                  <span>Role</span>
                  <input
                    value={composerState.role}
                    onChange={(event) =>
                      setComposerState({ ...composerState, role: event.target.value })
                    }
                  />
                </label>
                <label>
                  <span>Project</span>
                  <input
                    value={composerState.project}
                    onChange={(event) =>
                      setComposerState({ ...composerState, project: event.target.value })
                    }
                  />
                </label>
                <label>
                  <span>Channel</span>
                  <select
                    value={composerState.channel}
                    onChange={(event) =>
                      setComposerState({ ...composerState, channel: event.target.value })
                    }
                  >
                    {postChannels.map((channel) => (
                      <option key={channel} value={channel}>
                        {channel}
                      </option>
                    ))}
                  </select>
                </label>
                <label>
                  <span>Priority</span>
                  <select
                    value={composerState.priority}
                    onChange={(event) =>
                      setComposerState({ ...composerState, priority: event.target.value })
                    }
                  >
                    {postPriorities.map((priority) => (
                      <option key={priority} value={priority}>
                        {priority}
                      </option>
                    ))}
                  </select>
                </label>
                <label>
                  <span>Mood</span>
                  <select
                    value={composerState.mood}
                    onChange={(event) =>
                      setComposerState({ ...composerState, mood: event.target.value })
                    }
                  >
                    {moodOptions.map((mood) => (
                      <option key={mood} value={mood}>
                        {mood}
                      </option>
                    ))}
                  </select>
                </label>
              </div>

              <div className="composer-bottom">
                <div className="composer-hint">
                  <span>{composerState.channel}</span>
                  <span>{composerState.priority}</span>
                  <span>{composerState.project}</span>
                </div>
                <button className="publish-button" disabled={isSubmitting} type="submit">
                  {isSubmitting ? "Posting..." : "Post"}
                </button>
              </div>
            </div>
          </div>
        </form>

        <section className="feed-header">
          <div className="tabs" aria-label="Channel filters">
            {channelOptions.map((channel) => (
              <button
                className={channel === activeChannel ? "tab active" : "tab"}
                key={channel}
                onClick={() => setActiveChannel(channel)}
                type="button"
              >
                {channel}
              </button>
            ))}
          </div>
          <div className="priority-strip" aria-label="Priority filters">
            {priorityOptions.map((priority) => (
              <button
                className={priority === activePriority ? "filter-pill active" : "filter-pill"}
                key={priority}
                onClick={() => setActivePriority(priority)}
                type="button"
              >
                {priority}
              </button>
            ))}
          </div>
        </section>

        <section className="feed-list">
          {feedState.status === "loading" ? (
            <p className="muted">Loading the team feed from the .NET API...</p>
          ) : feedState.status === "error" ? (
            <p className="error">{feedState.message}</p>
          ) : (
            visiblePosts.map((post) => (
              <article className="post-row" key={post.id}>
                <div className="avatar">{getInitials(post.author)}</div>
                <div className="post-body">
                  <div className="post-head">
                    <div className="post-identity">
                      <strong>{post.author}</strong>
                      <span>{post.role}</span>
                      <span className="dot-separator">·</span>
                      <span>{formatRelativeTime(post.postedAt)}</span>
                    </div>
                    <span className={`priority-badge priority-${post.priority.toLowerCase()}`}>
                      {post.priority}
                    </span>
                  </div>

                  <p className="post-message">{post.message}</p>

                  <div className="post-tags">
                    <span className="meta-tag">{post.channel}</span>
                    <span className="meta-tag">{post.project}</span>
                    <span className="meta-tag">{post.mood}</span>
                  </div>

                  <div className="engagement-row">
                    <span>Replies {post.replies}</span>
                    <span>Boosts {Math.max(0, Math.floor(post.likes / 2))}</span>
                    <span>Likes {post.likes}</span>
                    <span>Share</span>
                  </div>
                </div>
              </article>
            ))
          )}
        </section>
      </section>

      <aside className="right-rail">
        <div className="search-shell">
          <input aria-label="Search team pulse" placeholder="Search team pulse" />
        </div>

        <section className="rail-card">
          <h2>Today</h2>
          <div className="metric-grid">
            <div>
              <span>Total posts</span>
              <strong>{summary.totalPosts}</strong>
            </div>
            <div>
              <span>Critical updates</span>
              <strong>{summary.criticalUpdates}</strong>
            </div>
            <div>
              <span>Open blockers</span>
              <strong>{summary.activeBlockers}</strong>
            </div>
          </div>
        </section>

        <section className="rail-card">
          <h2>Channel momentum</h2>
          <ul className="rail-list">
            {channelBreakdown.map((item) => (
              <li key={item.channel}>
                <div>
                  <strong>{item.channel}</strong>
                  <span>{item.count} live posts</span>
                </div>
                <em>{item.count > 0 ? "Active" : "Quiet"}</em>
              </li>
            ))}
          </ul>
        </section>

        <section className="rail-card">
          <h2>Top contributors</h2>
          <ul className="rail-list">
            {summary.topContributors.map((contributor) => (
              <li key={contributor.name}>
                <div>
                  <strong>{contributor.name}</strong>
                  <span>{contributor.postCount} updates</span>
                </div>
                <em>{getInitials(contributor.name)}</em>
              </li>
            ))}
          </ul>
        </section>
      </aside>
    </main>
  );
}

function formatRelativeTime(value: string) {
  const deltaMinutes = Math.round(
    (new Date(value).getTime() - Date.now()) / (1000 * 60)
  );

  if (Math.abs(deltaMinutes) < 60) {
    return relativeTime.format(deltaMinutes, "minute");
  }

  const deltaHours = Math.round(deltaMinutes / 60);

  if (Math.abs(deltaHours) < 24) {
    return relativeTime.format(deltaHours, "hour");
  }

  return relativeTime.format(Math.round(deltaHours / 24), "day");
}

function getInitials(value: string) {
  return value
    .split(" ")
    .map((part) => part[0])
    .join("")
    .slice(0, 2)
    .toUpperCase();
}

export default App;
