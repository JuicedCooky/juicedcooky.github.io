"""Fetch public GitHub activity into github-activity.json for the home page's Activity section.

Run by .github/workflows/github-activity.yml once a day. To run it by hand:
    GITHUB_TOKEN=<token> python scripts/github_activity.py
Only public data is written: the contribution calendar (counts per day), the most
recently pushed public repositories, and how many public repositories use each main language.
"""

import json
import os
import sys
import urllib.request
from datetime import datetime, timezone
from pathlib import Path

LOGIN = "JuicedCooky"
OUT = Path(__file__).resolve().parent.parent / "github-activity.json"
RECENT = 6          # repositories in the "Recently pushed" list
LANGUAGES = 6       # languages in the "Top languages" list

QUERY = """
query($login: String!) {
  user(login: $login) {
    login
    url
    contributionsCollection {
      contributionCalendar {
        totalContributions
        weeks { contributionDays { date contributionCount } }
      }
    }
    recent: repositories(first: 100, privacy: PUBLIC, isFork: false, ownerAffiliations: OWNER,
                         orderBy: {field: PUSHED_AT, direction: DESC}) {
      totalCount
      nodes {
        name
        url
        description
        pushedAt
        stargazerCount
        primaryLanguage { name }
        defaultBranchRef {
          target {
            ... on Commit {
              history(first: 1) { nodes { messageHeadline committedDate url } }
            }
          }
        }
      }
    }
  }
}
"""


def fetch(token):
    body = json.dumps({"query": QUERY, "variables": {"login": LOGIN}}).encode()
    req = urllib.request.Request(
        "https://api.github.com/graphql",
        data=body,
        headers={"Authorization": f"bearer {token}", "Content-Type": "application/json",
                 "User-Agent": "portfolio-activity-script"},
    )
    with urllib.request.urlopen(req, timeout=30) as res:
        data = json.load(res)
    if data.get("errors"):
        raise RuntimeError(data["errors"])
    return data["data"]["user"]


def build(user):
    cal = user["contributionsCollection"]["contributionCalendar"]
    days = [d for w in cal["weeks"] for d in w["contributionDays"]]

    repos = user["recent"]["nodes"]
    recent = []
    for r in repos[:RECENT]:
        target = (r.get("defaultBranchRef") or {}).get("target") or {}
        commits = (target.get("history") or {}).get("nodes") or []
        c = commits[0] if commits else None
        recent.append({
            "name": r["name"],
            "url": r["url"],
            "description": r["description"] or "",
            "language": (r["primaryLanguage"] or {}).get("name"),
            "stars": r["stargazerCount"],
            "pushedAt": r["pushedAt"],
            "commit": {"message": c["messageHeadline"], "date": c["committedDate"], "url": c["url"]} if c else None,
        })

    # Count repositories by main language. Byte totals would be dominated by
    # notebook outputs and generated files, so they say little about the code itself.
    totals = {}
    for r in repos:
        name = (r["primaryLanguage"] or {}).get("name")
        if name:
            totals[name] = totals.get(name, 0) + 1
    languages = sorted(totals.items(), key=lambda kv: (-kv[1], kv[0]))[:LANGUAGES]

    return {
        "generated": datetime.now(timezone.utc).strftime("%Y-%m-%dT%H:%M:%SZ"),
        "login": user["login"],
        "url": user["url"],
        "publicRepos": user["recent"]["totalCount"],
        "total": cal["totalContributions"],
        "start": days[0]["date"],
        "counts": [d["contributionCount"] for d in days],
        "recent": recent,
        "languages": [{"name": n, "repos": c} for n, c in languages],
        "languageScope": len(repos),
    }


def main():
    token = os.environ.get("GITHUB_TOKEN") or os.environ.get("GH_TOKEN")
    if not token:
        sys.exit("Set GITHUB_TOKEN (or GH_TOKEN) to a token that can read public GitHub data.")
    data = build(fetch(token))
    OUT.write_text(json.dumps(data, indent=1, ensure_ascii=False) + "\n", encoding="utf-8")
    print(f"Wrote {OUT.name}: {data['total']} contributions, {len(data['recent'])} recent repos")


if __name__ == "__main__":
    main()
