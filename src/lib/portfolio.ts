/**
 * src/lib/portfolio.ts
 *
 * Grouping of GitHub repositories into portfolio sections. Shared by the
 * /portfolio page and its Markdown representation.
 */

import type { GitHubPinnedRepo, GitHubRepo } from "@/lib/github";

// Matches docs/github-topic-schema.md
export const TOPIC_LABELS: Record<string, string> = {
  security:   "Security",
  cloud:      "Cloud & IaC",
  automation: "Automation",
  tooling:    "Tooling",
  web:        "Web Apps",
  learning:   "Sandbox",
};
export const TOPIC_ORDER = ["security", "cloud", "automation", "tooling", "web", "learning"] as const;

export interface Section {
  key:   string;
  label: string;
  repos: GitHubRepo[];
}

function groupByTopic(repos: GitHubRepo[]): Section[] {
  const buckets = new Map<string, GitHubRepo[]>(TOPIC_ORDER.map(t => [t, []]));
  const rest: GitHubRepo[] = [];

  for (const repo of repos) {
    const primary = TOPIC_ORDER.find(t => repo.topics.includes(t));
    if (primary) buckets.get(primary)!.push(repo);
    else rest.push(repo);
  }

  const sections: Section[] = TOPIC_ORDER
    .map(t => ({ key: t, label: TOPIC_LABELS[t], repos: buckets.get(t)! }))
    .filter(s => s.repos.length > 0);

  if (rest.length > 0) sections.push({ key: "other", label: "Other", repos: rest });
  return sections;
}

/** True when at least one repo carries a known topic label. */
export function hasTopicLabels(repos: GitHubRepo[]): boolean {
  return repos.some(r => r.topics.some(t => TOPIC_LABELS[t]));
}

/** Topic sections when topics are applied, otherwise one flat section. */
export function portfolioSections(repos: GitHubRepo[]): Section[] {
  return hasTopicLabels(repos)
    ? groupByTopic(repos)
    : [{ key: "all", label: "All Projects", repos }];
}

export function pinnedToRepo(r: GitHubPinnedRepo): GitHubRepo {
  return {
    name:             r.name,
    description:      r.description,
    html_url:         r.url,
    homepage:         null,
    language:         r.primaryLanguage?.name ?? null,
    stargazers_count: r.stargazerCount,
    pushed_at:        r.pushedAt,
    topics:           [],
  };
}
