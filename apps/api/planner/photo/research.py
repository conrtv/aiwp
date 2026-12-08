"""Bounded discovery. Search text is evidence; it never drives application actions."""

import html
import json
import os
import re
from pathlib import Path
from urllib.parse import urlsplit

import httpx
from pydantic import BaseModel, Field

from .schema import Evidence, Finding, Snapshot


class WebHit(BaseModel):
    title: str
    url: str
    description: str = ""


class WebHits(BaseModel):
    results: list[WebHit] = Field(default_factory=list)


class SearchResponse(BaseModel):
    web: WebHits = Field(default_factory=WebHits)


def provider():
    value = os.getenv("PHOTO_RESEARCH_PROVIDER", "fixture")
    if value not in {"fixture", "brave"}:
        raise ValueError("Unknown photography provider")
    return value


def normalized(value):
    return " ".join(re.findall(r"[^\W_]+", value.casefold()))


def clean(value):
    return " ".join(html.unescape(re.sub(r"<[^>]+>", " ", value)).split())


def identity(finding):
    if finding.evidence.url:
        return finding.evidence.url.host.lower().removeprefix("www.")
    return normalized(finding.name)


def excluded(finding, exclusions):
    aliases = [normalized(finding.name), normalized(identity(finding)).replace(" ", "")]
    for entry in exclusions:
        key = normalized(entry.name)
        if key and (key in aliases[0] or key.replace(" ", "") in aliases[1]):
            return True
    return False


def fixture_findings(ctx):
    if not any(x in normalized(ctx.area or "").split() for x in ("madison", "wisconsin")):
        return []
    rows = json.loads(Path(__file__).with_name("fixtures.json").read_text(encoding="utf-8"))
    results = []
    for row in rows:
        if ctx.brief.ceiling and ctx.currency == "USD" and row.get("floor", 0) > ctx.brief.ceiling:
            continue
        results.append(
            (row["name"], Evidence(origin="fixture", excerpt=row["excerpt"], price=row.get("price")))
        )
    return results


def web_findings(ctx):
    style_terms = [
        s
        for s in (
            "candid",
            "documentary",
            "editorial",
            "film",
            "portrait",
            "natural light",
            "traditional",
            "fine art",
        )
        if s in (ctx.style or "").casefold()
    ]
    terms = [ctx.area[:140], "wedding photographer", *style_terms]
    if ctx.brief.hours:
        terms.append(f"{ctx.brief.hours} hours")
    if ctx.brief.ceiling:
        terms.append(f"packages {ctx.currency} {ctx.brief.ceiling:f}")
    response = httpx.get(
        "https://api.search.brave.com/res/v1/web/search",
        headers={"X-Subscription-Token": os.environ["BRAVE_SEARCH_API_KEY"], "Accept": "application/json"},
        params={"q": " ".join(terms), "count": 15, "text_decorations": "false"},
        timeout=15,
    )
    response.raise_for_status()
    results = []
    for item in SearchResponse.model_validate(response.json()).web.results[:15]:
        url = item.url
        parts = urlsplit(url)
        if parts.scheme not in {"https", "http"} or not parts.hostname or parts.username or parts.password:
            continue
        title = clean(item.title)
        excerpt = clean(item.description)
        content = (title + " " + excerpt).casefold()
        # Keep identifiable studio pages. Roundups and marketplaces are poor evidence for a recipient.
        excluded_hosts = (
            "theknot.com",
            "weddingwire.com",
            "reddit.com",
            "yelp.com",
            "instagram.com",
            "facebook.com",
            "pinterest.com",
            "zola.com",
            "brides.com",
            "thumbtack.com",
        )
        if any(parts.hostname == host or parts.hostname.endswith("." + host) for host in excluded_hosts):
            continue
        if (
            not excerpt
            or "wedding" not in content
            or "photograph" not in content
            or re.search(
                r"\b(best\s+\d+|top\s+\d+|photographers in|directory|photographers near)\b",
                title,
                re.IGNORECASE,
            )
        ):
            continue
        segments = re.split(r"\s+[|–—-]\s+|\s*\|\s*", title)
        name = next((s for s in segments if s and "wedding photographer" not in s.casefold()), title)
        if not name.strip():
            continue
        excerpt = excerpt[:500]
        price = (
            "Price mentioned in the indexed excerpt. Confirm package, currency and current rate."
            if re.search(r"[$£€]\s*\d", excerpt)
            else None
        )
        results.append((name[:140], Evidence(origin="web", url=url, excerpt=excerpt, price=price)))
    return results


def discover(ctx: Snapshot):
    if ctx.brief.names:
        rows = [
            (
                name,
                Evidence(
                    origin="couple",
                    supplied_quote=ctx.brief.quotes.get(name),
                    excerpt="Added by a wedding member. Studio details have not been independently checked.",
                ),
            )
            for name in ctx.brief.names
        ]
    elif ctx.provider == "fixture":
        rows = fixture_findings(ctx)
    else:
        rows = web_findings(ctx)
    found = {}
    for name, ev in rows:
        if ev.origin == "couple":
            fit = "One of your existing options. Ask the studio to confirm fit and terms."
        else:
            words = set(normalized(ctx.style or "").split()) & set(normalized(ev.excerpt).split())
            words = sorted(w for w in words if len(w) > 3)
            fit = (
                f"The source mentions {', '.join(words[:3])}, matching your preferences."
                if words
                else f"Returned for your search in {(ctx.area or '')[:140]}. Confirm the service area and style."
            )
        item = Finding(name=name, evidence=ev, fit=fit)
        if not excluded(item, ctx.exclusions):
            found.setdefault(identity(item), item)
    ranked = sorted(found.values(), key=lambda x: not x.fit.startswith("The source mentions"))
    return ranked[: 6 if ctx.brief.names else 3]


def inquiry(ctx: Snapshot, name):
    when = ctx.date.isoformat() if ctx.date else ctx.season or "a date we are still deciding"
    details = [f"We are planning our wedding for {when}" + (f" in {ctx.area}" if ctx.area else "") + "."]
    if ctx.style:
        details.append(f"Our preferences include {ctx.style}.")
    if ctx.brief.hours:
        details.append(f"We are looking for {ctx.brief.hours} hours of coverage.")
    if ctx.brief.ceiling:
        details.append(f"Our photography budget is up to {ctx.currency} {ctx.brief.ceiling:,f}.")
    availability = (
        "Are you available on our date?" if ctx.date else "What availability do you have around that time?"
    )
    return (
        f"Hi {name},\n\n"
        + " ".join(details)
        + "\n\n"
        + availability
        + " Could you share a comparable gallery and an itemized quote covering travel, taxes, extra hours and deliverables?\n\nThank you!"
    )
