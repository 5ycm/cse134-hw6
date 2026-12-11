# Brian Maloney's portfolio (CSE 134B HW6)

Live site: https://jolly-torrone-569e89.netlify.app/

## Build and preview

I tested this with Node 22.

```
npm install
npm run build
npm start
```

`npm run build` puts the finished site in the `_site/` folder. `npm start` builds it and serves it at http://localhost:8080/.

To move the site to another host, run `npm run build` and upload what's inside `_site/`. You can also point the host at this repo with the build command `npm run build` and the publish folder `_site`. Netlify gets both from `netlify.toml`.

## Where things are

- `eleventy.config.js` is the Eleventy config. It copies `src/assets/` to the root of the site and adds a `byOrder` filter for sorting projects.
- `src/_includes/base.njk` is the layout every page uses. It pulls in `nav.njk` and `footer.njk`.
- `src/_includes/project.njk` is the template for each project page.
- `src/projects/` has one Markdown file per project. `projects.json` in that folder gives them all the same layout, tag and URL pattern.
- `src/projects.njk` is the project list at `/projects/`.
- `src/index.njk`, `src/contact.njk` and `src/experiments.njk` are the other pages.
- `src/assets/repo-activity.js` is my Web Component.
- `src/assets/style.css`, `theme.js` and `form.js` are the styles, the light/dark theme and the contact form checks from earlier homeworks.
- `src/assets/dog-panel.js` is my HW5 dog widget. It only lives on the Experiments page now.

## Rebuild checks

Part 1: the nav is in `src/_includes/nav.njk` and the footer is in `src/_includes/footer.njk`. If you change the footer text and run `npm run build`, the change shows up on all of these:

- https://jolly-torrone-569e89.netlify.app/
- https://jolly-torrone-569e89.netlify.app/projects/
- https://jolly-torrone-569e89.netlify.app/contact/
- https://jolly-torrone-569e89.netlify.app/experiments/

Part 2: each project is a Markdown file in `src/projects/` with a title, summary, year, role and order at the top. I started with Bike Buddy and CSLineups. Then I added `portfolio-site.md` as a third file and rebuilt. It showed up on the list and got its own page, and I didn't touch any template to do it.

- List: https://jolly-torrone-569e89.netlify.app/projects/
- New page: https://jolly-torrone-569e89.netlify.app/projects/portfolio-site/

## Portfolio Walkthrough

### 1. Visitor task and design decisions

The site is for recruiters and anyone thinking about working with me. One thing they want to know is whether I actually code and what I've been working on lately.

From the homepage they can click "See my projects" or Projects in the nav, then open This Portfolio Site. That page has a section called "Recent work on this project" with my `<repo-activity>` component in it. It lists the latest commits to this site's repo, and each one links to the commit on GitHub. Above it there's a "Commits to show" menu, and under the list there's a Refresh button.

I put it on the project page because that's where someone is already asking what I did on the project. On the homepage it would just be a random box. It also only shows up on projects that have a `repo` field in their Markdown file (the `{% if repo %}` part of `project.njk`). Bike Buddy and CSLineups don't have public repos, so they don't get an empty box.

Files: the shared layout is `src/_includes/base.njk` with `nav.njk` and `footer.njk`. The page content is in `src/index.njk` and `src/projects/*.md`. The component is `src/assets/repo-activity.js`.

At build time, Eleventy turns the templates and Markdown into plain HTML files in `_site/`, including the project list and every project page. In the browser, `repo-activity.js` defines the custom element and fetches `https://api.github.com/repos/5ycm/cse134-hw6/commits`. It checks what comes back and fills in the list without reloading the page.

### 2. Testing and failure recovery

I tested this on the live portfolio-site page.

When the request worked, the status said "Loading recent commits..." for a moment, then my commits showed up with "Up to date as of" and the time. I switched "Commits to show" to 3 and the list got shorter right away. After a reload it was still on 3, since the choice is saved in localStorage.

To make it fail, I opened DevTools, set the Network tab to Offline and pressed Refresh. The status turned red and said "Couldn't load recent commits from GitHub. Check your connection and try again." The button changed to "Try again". The commits that were already there stayed on the page.

Then I set the network back to No throttling and pressed Try again. The list loaded again and the status went back to "Up to date", and the page didn't reload.

With JavaScript turned off, every page still worked: the nav, the project list and each project page, since they're plain HTML from the build. Where the component goes, there was a link that says "View the commit history on GitHub". That link is written inside the `<repo-activity>` tag in `project.njk`, and the component swaps it out when JavaScript runs. The "Commits to show" menu didn't appear, because it starts out `hidden` and only the script shows it.

The code for all of this is `loadCommits()` in `repo-activity.js`: the `response.ok` check, the `catch` block and the "Try again" text.

### 3. Technical explanation (B. Fetch and error handling)

`fetch()` only goes to `catch` when the request can't finish at all, like when you're offline. A 404 or 403 still counts as a response, so `fetch()` resolves and just sets `response.ok` to `false`. That's why `loadCommits()` in `src/assets/repo-activity.js` checks it right after the request:

```js
if (!response.ok) {
  throw new Error(`HTTP status ${response.status}`);
}
```

Throwing there sends HTTP errors to the same `catch` block as network errors. So if GitHub sends back a 404 or a rate-limit 403, the visitor gets the same red message and Try again button as when they're offline. Without that check, the code would try to read the error body as commits and the list would end up empty with no explanation.

### 4. Changed requirement (A. The API is often down)

If GitHub were down a lot, I'd want the section to still show something, and say how old it is.

I'd change `repo-activity.js` so that after a successful load it saves the commits and the time to localStorage under `repo-activity:<repo>`. When a request fails, it would show the saved list with a line like "Couldn't reach GitHub. Showing commits saved on Dec 11." along with the Try again button. If nothing is saved yet, it would show the error and the GitHub link like it does now. Later I could also fetch the commits at build time with an Eleventy data file (`src/_data/commits.js`), so the page has a list in the HTML before any JavaScript runs.

The downside is that saved or build-time data can be out of date, and the visitor has to notice the "saved on" date. Fetching at build time also means a GitHub outage could break the build.

To test it, I'd load the page once while online, switch DevTools to Offline, press Try again and check that the saved list and date show up. Then I'd clear localStorage, stay offline, reload, and check that the error and the GitHub link show instead.

### 5. AI code review

I gave an AI assistant this function from `src/assets/repo-activity.js` along with the review prompt from the assignment:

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

![The AI's review of my toCommit function, part 1](ai-review-1.png)
![The AI's review of my toCommit function, part 2](ai-review-2.png)

What it recommended: it said the function is easy to maintain because it checks the URL, message and date first and only then builds the object it returns. That matches the code: the two `if` lines return `null` before the `return { url, message, date }` line runs. Its one change was to pull the URL check out into a helper called `isValidGitHubUrl(url)`, so the rule lives in one named place. It also said `startsWith` would let through a fake domain like `https://github.com.evil.com/`.

Would I adopt it: no, I'm leaving it as it is for now. The URL check only happens in one place. Line 142 of `repo-activity.js` is the only `startsWith` in the file, and the other GitHub URLs in the component are ones my own code builds from the `repo` attribute, so they don't need checking. A helper for one line would just be one more thing to jump to when reading it. The AI's own summary says the same thing: keep it unless the check gets reused. Its point about the fake domain is wrong, though. I tried `"https://github.com.evil.com/x".startsWith("https://github.com/")` and it returns `false`, because the `/` after `.com` is part of the string being checked. If I add a second component that uses GitHub links, I'd make the helper then, and I'd probably have it parse the URL with `new URL()` and check the hostname, like `validateImageUrl` did in my HW5 dog widget.

What I'd test first: `toCommit` is a regular top-level function, so I can call it from the browser console on the portfolio-site page. I'd check that a normal commit comes back as an object, and that a fake-domain URL, a missing message and a bad date each come back as `null`. I'd also check that a message with two lines only keeps the first line. Then I'd reload the page and make sure the commit list still shows up and still links to the right commits.
