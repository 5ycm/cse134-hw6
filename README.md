# Brian Maloney — Portfolio (CSE 134B HW6)

Deployed site: https://YOUR-SITE.netlify.app/

## Build and preview

Tested with **Node 22** (`node -v`).

```
npm install      # install Eleventy
npm run build    # build the site into _site/
npm start        # build and serve it at http://localhost:8080/
```

The generated output folder is **`_site/`**. To host the site anywhere else, run `npm run build` and upload the contents of `_site/`, or point the host at this repo with build command `npm run build` and publish folder `_site`. Netlify reads both from `netlify.toml`.

## Project layout

| Path | What it is |
|---|---|
| `eleventy.config.js` | Eleventy config: copies `src/assets/` to the site root, adds the `byOrder` filter |
| `src/_includes/base.njk` | Shared layout used by every page: head, header, theme button, main, footer |
| `src/_includes/nav.njk` | Shared navigation |
| `src/_includes/footer.njk` | Shared footer |
| `src/_includes/project.njk` | Template for every project detail page |
| `src/projects/*.md` | The project collection, one Markdown file per project |
| `src/projects/projects.json` | Settings shared by every project: layout, tag and URL |
| `src/projects.njk` | Project index at `/projects/` |
| `src/index.njk`, `src/contact.njk`, `src/experiments.njk` | Home, Contact and Experiments pages |
| `src/assets/repo-activity.js` | The `<repo-activity>` Web Component |
| `src/assets/style.css`, `theme.js`, `form.js` | Site styles, light/dark theme, contact form validation |
| `src/assets/dog-panel.js` | HW5 dog widget, kept only as a labeled demo on Experiments |

## Rebuild checks

**Part 1, shared layout.** The navigation is in `src/_includes/nav.njk` and the footer is in `src/_includes/footer.njk`. Both are pulled into every page by `src/_includes/base.njk`. Edit the footer text, run `npm run build`, and the change shows on every page:

- https://YOUR-SITE.netlify.app/
- https://YOUR-SITE.netlify.app/projects/
- https://YOUR-SITE.netlify.app/contact/
- https://YOUR-SITE.netlify.app/experiments/

**Part 2, collection.** Each project is a Markdown file in `src/projects/` with `title`, `summary`, `year`, `role` and `order` in its front matter. `src/projects.njk` lists them, and `src/_includes/project.njk` makes one page per file at `/projects/<file-name>/`. I started with Bike Buddy and CSLineups, then added `portfolio-site.md` as the third entry. After rebuilding, it appeared on the index and got its own page, without changing any template:

- Index: https://YOUR-SITE.netlify.app/projects/
- New detail page: https://YOUR-SITE.netlify.app/projects/portfolio-site/

## Portfolio Walkthrough

### 1. Visitor task and design decisions

My site is for recruiters and people deciding whether to work with me. One task they come to do is check that I actually write code, and what I have worked on lately.

From the homepage they click **See my projects** (or **Projects** in the nav), then open **This Portfolio Site**. On that page, the **Recent work on this project** section has the `<repo-activity>` component. It shows the latest commits to this site's repository, each linking to the commit on GitHub, with a **Commits to show** menu above it and a **Refresh** button.

I put it on the project detail page because that is where someone is already asking "what did he do on this project?" A random widget on the homepage wouldn't answer that. The component only appears on projects that have a `repo` field in their front matter (`src/_includes/project.njk`, the `{% if repo %}` block). That way, projects without a public repo don't show an empty box.

Files: the shared layout is `src/_includes/base.njk` (with `nav.njk` and `footer.njk`). Page content is in `src/index.njk` and `src/projects/*.md`. The component is `src/assets/repo-activity.js`.

At build time, Eleventy turns the Markdown and templates into plain HTML files in `_site/`, including the index and every detail page. In the browser, `repo-activity.js` defines the element and fetches `https://api.github.com/repos/5ycm/cse134-hw6/commits`. It checks the response and builds the commit list without reloading the page.

### 2. Testing and failure recovery

[VERIFY: replace each bracketed note with what you saw on the deployed site.]

- **Success:** on `/projects/portfolio-site/`, the status said "Loading recent commits…", then showed my latest commits and "Up to date as of [time]." Changing **Commits to show** to 3 shortened the list right away, and after a reload it was still 3.
- **Blocked request:** in DevTools → Network, I set throttling to **Offline** and pressed **Refresh**. The status turned red: "Couldn't load recent commits from GitHub. Check your connection and try again." The button changed to **Try again**, and the old list stayed visible.
- **Retry:** I set throttling back to **No throttling** and pressed **Try again**. The commits loaded and the status went back to "Up to date", without a page reload.
- **JavaScript disabled:** every page, the nav, the project index and each detail page still worked, because they are plain HTML from the build. In place of the component, the visitor sees a link, "View the commit history on GitHub", which is the fallback content inside `<repo-activity>` in `project.njk`. The count menu stays hidden, since it starts with `hidden` and only JS shows it.

Code: the error handling is in `loadCommits()` in `repo-activity.js` (the `response.ok` check and the `catch` block). The fallback link is in `src/_includes/project.njk`.

### 3. Technical explanation — B. Fetch and error handling

`fetch()` only rejects, going to `catch`, when the request can't complete at all, such as with no network or a blocked request. A 404 or 403 is still a response, so `fetch()` resolves with `response.ok` set to `false`. That's why `loadCommits()` in `src/assets/repo-activity.js` checks it right after the request:

```js
if (!response.ok) {
  throw new Error(`HTTP status ${response.status}`);
}
```

Throwing sends HTTP errors to the same `catch` block as network errors. The visitor sees the same red message and a **Try again** button in both cases, instead of a component stuck on "Loading". [VERIFY: to test, temporarily change `repo` in `portfolio-site.md` to a repo that doesn't exist, rebuild, and confirm the error shows. GitHub returns 404 for it.]

### 4. Changed requirement — A. The API is frequently unavailable

**Design:** the page should still show something useful, and be honest about how old it is.

**Approach:** in `repo-activity.js`, after a successful load, I would save the commits and the time in `localStorage` (key `repo-activity:<repo>`). When a request fails, the component would show the saved list with a note like "Couldn't reach GitHub. Showing commits saved on [date]," plus **Try again**. With nothing saved, it would show the current error and the history link. A further step would be to also fetch the commits at build time with Eleventy global data (a `src/_data/commits.js` file), so the page ships with a list even before JS runs.

**Tradeoff:** saved or build-time data can be out of date, and the visitor has to read the "saved on" date to know it. Build-time fetching also makes the build depend on GitHub.

**Testing:** load the page once online, go **Offline** in DevTools, press **Try again**, and check that the saved list and "saved on" note appear. Then clear `localStorage`, stay offline, reload, and check that the error and the history link show instead.

### 5. AI code review

[TODO: give the AI the excerpt below with the assignment's prompt, screenshot its answer, commit the screenshot as `ai-review.png`, then write your evaluation here.]

Excerpt to share (the `toCommit` function from `src/assets/repo-activity.js`):

```js
function toCommit(entry) {
  const url = entry?.html_url;
  const message = entry?.commit?.message;
  const date = new Date(entry?.commit?.author?.date);

  if (typeof url !== "string" || !url.startsWith("https://github.com/")) return null;
  if (typeof message !== "string" || Number.isNaN(date.getTime())) return null;

  return { url, message: message.split("\n")[0], date };
}
```

![Screenshot of the AI's code review](ai-review.png)

**What it recommended:** [TODO]

**Adopt, revise or reject, and why:** [TODO]

**What I would test first:** [TODO]
