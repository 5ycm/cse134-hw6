const MAX_COMMITS = 10;

class RepoActivity extends HTMLElement {
  static get observedAttributes() {
    return ["count"];
  }

  constructor() {
    super();
    this.commits = [];
    this.isLoading = false;
    this.built = false;

    this.handleRefreshClick = this.handleRefreshClick.bind(this);
  }

  connectedCallback() {
    if (this.built) return;
    this.built = true;
    this.buildInterface();
    this.loadCommits();
  }

  disconnectedCallback() {
    if (!this.built) return;
    this.button.removeEventListener("click", this.handleRefreshClick);
    this.built = false;
  }

  attributeChangedCallback(name) {
    if (name === "count" && this.built) {
      this.renderCommits();
    }
  }

  get count() {
    const value = Number(this.getAttribute("count"));
    if (Number.isInteger(value) && value > 0) {
      return Math.min(value, MAX_COMMITS);
    }
    return 5;
  }

  buildInterface() {
    this.replaceChildren();

    this.list = document.createElement("ol");
    this.list.className = "repo-activity__list";

    this.button = document.createElement("button");
    this.button.type = "button";
    this.button.className = "repo-activity__button";
    this.button.textContent = "Refresh";
    this.button.addEventListener("click", this.handleRefreshClick);

    this.status = document.createElement("p");
    this.status.className = "repo-activity__status";
    this.status.setAttribute("role", "status");

    this.historyLink = document.createElement("a");
    this.historyLink.href = `https://github.com/${this.getAttribute("repo")}/commits`;
    this.historyLink.textContent = "Full commit history on GitHub";

    this.append(this.status, this.list, this.button, this.historyLink);
  }

  handleRefreshClick() {
    this.loadCommits();
  }

  async loadCommits() {
    if (this.isLoading) return;
    this.setLoading(true);
    this.setStatus("Loading recent commits…", "loading");

    const repo = this.getAttribute("repo");
    const url = `https://api.github.com/repos/${repo}/commits?per_page=${MAX_COMMITS}`;

    try {
      const response = await fetch(url);

      if (!response.ok) {
        throw new Error(`HTTP status ${response.status}`);
      }

      const data = await response.json();
      if (!Array.isArray(data)) {
        throw new Error("Unexpected response from GitHub.");
      }

      this.commits = data.map(toCommit).filter(Boolean);
      this.renderCommits();

      const time = new Date().toLocaleTimeString([], { hour: "numeric", minute: "2-digit" });
      this.setStatus(`Up to date as of ${time}.`, "success");
      this.button.textContent = "Refresh";
    } catch (error) {
      console.error("Could not load commits.", error);
      this.setStatus("Couldn't load recent commits from GitHub. Check your connection and try again.", "error");
      this.button.textContent = "Try again";
    }

    this.setLoading(false);
  }

  renderCommits() {
    const items = this.commits.slice(0, this.count).map(function makeItem(commit) {
      const item = document.createElement("li");

      const link = document.createElement("a");
      link.href = commit.url;
      link.textContent = commit.message;

      const date = document.createElement("time");
      date.dateTime = commit.date.toISOString();
      date.textContent = commit.date.toLocaleDateString([], { month: "short", day: "numeric", year: "numeric" });

      item.append(link, " · ", date);
      return item;
    });

    this.list.replaceChildren(...items);
  }

  setLoading(loading) {
    this.isLoading = loading;
    this.button.disabled = loading;
    this.setAttribute("aria-busy", String(loading));
  }

  setStatus(message, state) {
    this.status.textContent = message;
    this.dataset.state = state;
  }
}

function toCommit(entry) {
  const url = entry?.html_url;
  const message = entry?.commit?.message;
  const date = new Date(entry?.commit?.author?.date);

  if (typeof url !== "string" || !url.startsWith("https://github.com/")) return null;
  if (typeof message !== "string" || Number.isNaN(date.getTime())) return null;

  return { url, message: message.split("\n")[0], date };
}

customElements.define("repo-activity", RepoActivity);

const COUNT_KEY = "repo-activity-count";
const COUNT_OPTIONS = ["3", "5", "10"];

function readSavedCount() {
  try {
    const saved = localStorage.getItem(COUNT_KEY);
    return COUNT_OPTIONS.includes(saved) ? saved : "5";
  } catch (error) {
    console.warn("Could not read the saved commit count.", error);
    return "5";
  }
}

function saveCount(count) {
  try {
    localStorage.setItem(COUNT_KEY, count);
  } catch (error) {
    console.warn("Could not save the commit count.", error);
  }
}

function handleCountChange(event) {
  const component = document.querySelector("repo-activity");
  component.setAttribute("count", event.target.value);
  saveCount(event.target.value);
}

function setUpCountControl() {
  const component = document.querySelector("repo-activity");
  const select = document.querySelector("#commit-count");
  const label = document.querySelector(".commit-count-label");
  if (!component || !select || !label) return;

  const saved = readSavedCount();
  select.value = saved;
  component.setAttribute("count", saved);

  label.hidden = false;
  select.hidden = false;
  select.addEventListener("change", handleCountChange);
}

if (document.readyState === "loading") {
  document.addEventListener("DOMContentLoaded", setUpCountControl);
} else {
  setUpCountControl();
}
