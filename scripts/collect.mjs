import { mkdir, writeFile } from "node:fs/promises";
import { validate } from "../docs/assets/activity.js";

// The job uses only the ephemeral token of this public repository. Never run
// against the owner's personal token, which can read private contributions.
if (
  process.env.GITHUB_ACTIONS !== "true" ||
  process.env.GITHUB_REPOSITORY !== "klausberend-lab/klausberend-lab" ||
  !process.env.GITHUB_TOKEN
)
  throw Error("Requires the public profile Actions job");
const now = new Date();
const query = `query($from: DateTime!, $to: DateTime!) {
 user(login: "klausberend-lab"){
  login
  contributionsCollection(from:$from,to:$to) {
    contributionCalendar { weeks { contributionDays { date contributionCount } } }
  }
 }
}`;
const today = now.toISOString().slice(0, 10);
const start = new Date(Date.parse(today) - 364 * 86400000);
const response = await fetch("https://api.github.com/graphql", {
  method: "POST",
  signal: AbortSignal.timeout(30000),
  headers: {
    Authorization: "Bearer " + process.env.GITHUB_TOKEN,
    "Content-Type": "application/json",
    "User-Agent": "pixxession-profile",
  },
  body: JSON.stringify({
    query,
    variables: { from: start.toISOString(), to: now.toISOString() },
  }),
});
if (!response.ok) throw Error("GitHub API " + response.status);
const { data, errors } = await response.json();
if (errors?.length) throw Error(errors.map((e) => e.message).join(" / "));
const user = data.user;
if (user?.login !== "klausberend-lab") throw Error("Unexpected public user");
const days = user.contributionsCollection.contributionCalendar.weeks
  .flatMap((w) => w.contributionDays)
  .filter((d) => d.date >= start.toISOString().slice(0, 10) && d.date <= today)
  .map((d) => [d.date, d.contributionCount]);
// Use the same public counters as the profile sidebar. An installation's
// GraphQL connections can have narrower visibility than the public account.
const profileResponse = await fetch(
  "https://api.github.com/users/klausberend-lab",
  {
    headers: {
      Accept: "application/vnd.github+json",
      "User-Agent": "pixxession-profile",
      Authorization: "Bearer " + process.env.GITHUB_TOKEN,
    },
    signal: AbortSignal.timeout(30000),
  },
);
if (!profileResponse.ok)
  throw Error("GitHub profile " + profileResponse.status);
const profile = await profileResponse.json();
if (profile.login !== user.login) throw Error("Profile mismatch");
const record = {
  at: now.toISOString(),
  repos: profile.public_repos,
  followers: profile.followers,
  following: profile.following,
  days,
};
validate(record);
await mkdir("docs/live", { recursive: true });
await writeFile("docs/live/profile.json", JSON.stringify(record) + "\n");
console.log(
  today,
  days.reduce((n, d) => n + d[1], 0),
  "public profile contributions over",
  days.length,
  "days",
);
