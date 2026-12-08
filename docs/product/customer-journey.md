# AI Wedding Planner — Complete Customer Journey

> Authoritative product experience specification. Read this before designing or implementing customer-facing functionality. This describes the intended full product, not a claim that every capability exists today.

## Product promise

**Enjoy being engaged. We'll handle the planning.**

The couple should feel as though they have hired a personal wedding planner, not learned to operate wedding management software. They express their vision, delegate outcomes, review meaningful options, make personal decisions, and enjoy their engagement. The planner takes responsibility for research, administration, communication, follow-through, and keeping the wedding organized within authorized boundaries.

The planner is an AI, not a human or a physical on-site coordinator. Its personality is warm, organized, dependable, calm, proactive, and candid about uncertainty. It remembers the wedding, asks only useful questions, and never invents progress.

This document takes precedence over older customer-facing design briefs where they conflict. Preserve existing security, data integrity, authorization, and reliability requirements. Engineering architecture serves this experience; it does not dictate it.

## Reading this journey

Emma and James are fictional customers planning a romantic garden wedding near Nashville on September 18, 2027, with a $25,000 budget and approximately 120 guests. All vendor names, quotes, messages, counts, and dates below are illustrative, not live findings. Timing is approximate and must adapt to the actual couple, culture, wedding format, and existing progress. The journey is not a mandatory linear wizard.

## Phase 1 — Discovery and onboarding

*Approximately 12 months before the wedding.*

### 1. Landing page

The couple discovers the service through social media, recommendations, or another couple's wedding website. The landing page sells relief and meaningful delegation rather than a feature inventory.

**Screen specification:** editorial engagement photography, generous whitespace, elegant typography, warm ivory and muted sage accents, a concise promise, and a prominent primary action. Avoid an enterprise dashboard aesthetic.

Suggested copy:

> Enjoy being engaged. We'll handle the planning.
>
> From finding your dream venue to coordinating your wedding day, meet the planner that's always working for you.

Primary action: **Meet your planner**. Explain current capabilities honestly; show pricing or free entry only when actually supported.

### 2. Account creation

Offer email authentication and supported social sign-in options. Create a private wedding workspace. One partner can begin immediately and invite the other now or later. Both have individual identities and share wedding information, decisions, planner progress, and conversations according to their permissions. Preserve progress across devices and sessions.

### 3. Meet the planner

Begin a guided consultation rather than a long administrative form.

> Planner: Congratulations on your engagement! I'm here to help you plan your wedding and take as much of the work off your hands as possible. Where are you in your wedding planning journey?

Present three attractive choices:

- We just got engaged.
- We've already started planning.
- Our wedding is coming up soon.

Adapt subsequent questions and recommendations to the answer. A couple with eight booked vendors should not be sent through vendor discovery again. Allow free-text answers, corrections, skipping, and resuming.

### 4. Wedding consultation

Collect information gradually, mixing conversational questions, structured selections, and visual choices. Save confirmed answers as the consultation progresses.

| Topic | Information |
|---|---|
| Couple | Names, partner invitation |
| Date | Exact date, season, flexibility, or unknown |
| Location | City, region, destination, or unknown |
| Budget | Target, currency, flexibility |
| Guests | Estimate or range |
| Vision | Style, atmosphere, inspiration |
| Priorities | What matters most, tradeoffs |
| Traditions | Cultural, religious, personal, accessibility requirements |
| Existing plans | Bookings, contracts, decisions, outstanding work |
| Delegation | Preferred involvement and communication permissions |

**Screen example:** “What do you imagine when you picture your wedding?” Show image-led choices for romantic garden, classic elegance, modern minimalist, rustic countryside, and “I'm still figuring it out.” Allow multiple preferences and custom descriptions.

Ask human-centered questions such as “What are the three things you care about most?”, “Is there anything you absolutely don't want?”, and “Would you rather spend more on photography or the guest experience?” Avoid asking for information already known. Let existing documents or pasted information establish context with review of uncertain extractions.

### 5. Establish planner permissions

Explain what the planner can handle and let the couple change permissions later. Present understandable controls for independent research, routine vendor inquiries, follow-ups, wedding party coordination, preparing website updates, and arranging appointments. Research and reversible preparation can be authorized broadly; external communication and publishing require scoped authorization, recipient consent where applicable, and appropriate previews. Booking, binding terms, and payments always require explicit human authorization.

Suggested reassurance: “You'll always have the final say on bookings, contracts and payments.” Do not imply an enabled capability exists before its integration works.

## Phase 2 — Your wedding plan comes together

*Approximately 10–12 months before the wedding.*

### 6. Build the initial plan

At the end of onboarding, the planner prepares a personalized roadmap, budget allocation proposal, milestones, and immediate priorities. Reuse the existing durable plan-generation foundation.

**Screen specification:** “Let's bring your wedding to life.” Show genuine progress such as understanding the wedding vision, building the timeline, allocating the budget, and identifying priorities. Do not animate invented completion steps. Tell the couple they can leave; notify them when ready if notifications are configured.

On return, present a readable plan with assumptions, dependencies, and the first recommended delegation. Allow review, edits, and approval. Preserve completed work and manual edits on future revisions. Unknown dates should produce relative milestones rather than invented dates.

### 7. First home experience

The home screen is the relationship with the planner, not a database dashboard.

**Illustrative screen hierarchy:**

- Emma & James; wedding date; understated countdown.
- A note from your planner: “Your wedding plan is ready! I recommend finding your venue first since it will influence your date, catering options and overall budget.”
- A prominent next-step card with venue imagery, explanation, and **Have my planner handle this**.
- Supporting wedding-at-a-glance information: $25,000 budget, 120 estimated guests, booking progress.
- Decisions needing attention, active work, external waiting, recently handled work, upcoming deadlines.
- Persistent natural-language entry: “What can I take care of for you?”
- Suggested navigation: Home, Planner, Plan, People, More. Supporting tools remain accessible without dominating the home.

Always answer: What is my planner doing? What do I need to decide? What has been handled? Are we on track? Avoid empty generic metric grids and a bolted-on Ask AI button.

## Phase 3 — Finding and booking vendors

*Approximately 8–12 months before the wedding.*

### 8. Delegate vendor discovery

Emma selects **Find your wedding venue**. The planner reuses location, guest count, budget, and aesthetic.

> Planner: Based on your wedding vision, I'll look for garden-style venues around Nashville that accommodate at least 120 guests. I've allocated $6,000 toward the venue. Does that sound right?
>
> Emma: Yes! We'd prefer somewhere within 45 minutes of Nashville.
>
> Planner: Perfect. I'll research suitable venues, compare their packages and work toward finding options available on your preferred date.

Show a concise editable objective: location within 45 minutes of Nashville, capacity 120+, budget up to $6,000, romantic garden style, goal of three qualified options if available. Primary action: **Leave it with me**.

The couple can close the app. The objective persists. Also support “We already have options,” “We already have quotes,” and “We've already booked” as alternate entry points into the same vendor lifecycle.

### 9. The planner works independently

Research real candidates, filter against constraints, identify unknowns, and prepare or send inquiries according to authorization. Keep sources and timestamps. Availability is unconfirmed until supported by vendor evidence.

**Illustrative objective screen:** Find our wedding venue — Waiting for replies. Activity: researched 24 venues; identified eight suitable venues; shortlisted five; sent five authorized inquiries; collecting responses; preparing comparison. Counters: five contacted, three replied, two qualified. Next action: follow up with two venues Thursday.

Every displayed event must correspond to actual recorded work. Track each vendor independently. A manual outreach fallback must explicitly distinguish drafts, copied messages, user-reported sends, and actual delivery. Persist external waiting and resume on replies or scheduled follow-ups.

### 10. Receive a decision-ready shortlist

Notify Emma when useful results are ready, not for every intermediate step.

Illustrative shortlist (fictional):

| Venue | Price | Relevant details |
|---|---:|---|
| Willow Garden Estate | $5,500 | 150 guests, outdoor ceremony, tables/chairs included |
| The Glasshouse | $5,900 | 130 guests, indoor rain contingency |
| Magnolia House | $4,800 | 175 guests, historic estate |

Only label availability confirmed when actual evidence supports it. Show photography, meaningful differences, sources, quote dates, unknown fees, and why each fits. Compare equivalent packages with deterministic calculations. Allow corrections, exclusions, further research, and inspection of original correspondence.

> Planner: I recommend touring Willow Garden Estate and Magnolia House. Both fit your vision, and Magnolia House would leave more room in your photography budget.

Primary next action: **Have my planner arrange tours**. Do not force a recommendation if evidence is insufficient.

### 11. Coordinate venue tours

> Emma: Can you schedule tours for the first two next Saturday?

With configured calendar and communication permissions, check availability, prepare or send inquiries, reconcile responses, and record confirmed appointments. If integrations are unavailable, provide a clear manual path. Show address, contact, confirmed time, and useful tour questions. Never present a requested appointment as confirmed.

### 12. Confirm the booking

> Emma: We loved Willow Garden Estate. We signed the contract and paid the deposit.

Emma uploads the contract. Extract relevant terms and present a reviewable proposal with source excerpts and page references where available.

| Proposed update | Value |
|---|---|
| Venue | Willow Garden Estate |
| Wedding date | September 18, 2027 |
| Total commitment | $5,500 |
| Deposit reported paid | $1,500 |
| Remaining balance | $4,000 |
| Final payment | August 19, 2027 |

After explicit confirmation, update the booking, budget, payment obligations, planning task, timeline constraints, and proposed website details. Identify outside catering requirements and suggest the next objective. Preserve the original contract privately. Distinguish a preferred option from a booked vendor, a payment obligation from a payment made, and a proposed website change from a published one. Apply confirmed changes once even on retry.

### 13. Repeat across vendor categories

| Category | Planner responsibility |
|---|---|
| Photographer | Portfolio fit, availability, coverage, pricing, shot-list requirements |
| Caterer | Menus, per-person costs, minimums, dietary needs, tastings |
| Florist | Style fit, seasonal flowers, proposals, delivery |
| DJ/band | Availability, packages, equipment, music cues |
| Baker | Designs, servings, pricing, tastings |
| Rentals | Quantities, delivery, setup, collection |
| Hair/makeup | Services, participant requirements, schedules |
| Transportation | Capacity, routes, travel times, shuttle arrangements |
| Hotels | Room block research, terms, coordination |

Support concurrent objectives where dependencies permit. Implement photography as the first representative end-to-end workflow if following the existing roadmap; venue discovery is an equally important customer-facing example, not a requirement to build it first.

## Phase 4 — Everyday planning

*Throughout the engagement.*

### 14. Return to meaningful progress

The couple may go days without opening the app. On return, show changes since their last visit.

**Illustrative home:** Good morning, Emma. 246 days to go. “I've been taking care of a few things while you've been away.” Four active objectives, two decisions, 23 handled items (only if supported by records).

Needs your decision: choose your photographer (three confirmed options), review catering proposal (one fee needs clarification). Handled since last visit: received two quotes, followed up with florist, recorded venue deposit, added confirmed cake tasting. Waiting: show who owes a response and next follow-up.

A concise briefing is more valuable than a generic checklist. Let either partner open the underlying objective, evidence, or decision. Avoid notification fatigue and redundant approvals.

### 15. Communicate naturally from anywhere

| Request | Expected behavior |
|---|---|
| Can we afford a videographer? | Calculate remaining budget and evaluate options |
| I don't like the florist we found | Record the reason, exclude or revise, resume research |
| Move the cake tasting to next week | Coordinate an authorized change; distinguish requested and confirmed |
| What am I forgetting? | Review outstanding obligations, dependencies and deadlines |
| We decided to invite 20 more people | Identify catering, seating, capacity and budget effects |
| Find a rehearsal dinner location | Start a persistent objective |

Conversation is an interface to the shared wedding workspace, not a disconnected chatbot. Interpret intent, retrieve relevant context, execute authorized work, and return an outcome or focused question. Link consequential actions to structured records and evidence. Provide direct manual editing for customers who prefer it.

## Phase 5 — Wedding design and website

*Approximately 6–9 months before the wedding.*

### 16. Develop the wedding aesthetic

Allow inspiration uploads, saved ideas, notes, and conversational refinements. Create an editable mood board with images, colors, textures, and style descriptions. Example: romantic garden, timeless, natural textures; sage (#87977e), eucalyptus (#c5cbb5), ivory (#f3ecdd), champagne (#cdb99e), rose (#caa6a0). Show inspiration for tablescapes, bouquets, stationery, attire, and ceremony decor.

The planner uses the approved style profile in vendor research, decor recommendations, stationery, and website generation. When preferences change, identify affected outstanding decisions without silently changing confirmed arrangements. Distinguish inspiration from purchased or booked items.

### 17. Create the wedding website

> Planner: Your venue and wedding date are confirmed. Would you like me to put together your wedding website?

Reuse existing approved information. Offer beautiful customizable templates, photos, editable sections, preview, and explicit publishing. Provide a shareable URL.

**Illustrative template:** warm ivory background, serif names Emma & James, editorial engagement photo, September 18, 2027, Willow Garden Estate near Nashville, prominent RSVP action, navigation for Our Story, Details, Travel, RSVP. Include schedule, accommodations, registry, FAQs, and accessibility information as appropriate.

Allow traditional editing and conversational changes, such as “Add the hotel information.” Preview changes before publication unless covered by explicit standing authorization. Never publish private wedding data or draft plans accidentally. Keep approved guest-facing details synchronized with the wedding.

### 18. Save-the-dates

Prepare digital or print-ready designs matching the approved aesthetic. Reuse names, date, location, and website URL. Preview recipient lists and personalized messages, obtain authorization, and track distribution. Support export for professional printing. Never imply physical mail was sent unless an actual fulfillment integration confirms it.

## Phase 6 — Wedding party coordination

*Approximately 4–8 months before the wedding.*

### 19. Invite the wedding party

Emma adds bridesmaids; James adds groomsmen. Support flexible roles and nontraditional wedding parties. Each participant receives a personalized invitation to a limited-access portal without needing to install an app.

**Illustrative portal:** Welcome, Olivia! You're a bridesmaid. Responsibilities: order dress (complete), confirm arrival (due May 15), schedule alterations (due July 1). Upcoming events: bridal shower June 12, rehearsal September 17. Action: Ask the wedding planner.

Participants see only their relevant responsibilities, attire details, schedules, and approved information. Support revocation and secure invitation links.

### 20. Delegate responsibilities

> Emma: Make sure everyone orders their bridesmaid dresses before the end of the month.

The planner creates an objective, identifies relevant participants, prepares dress details and reminders, contacts authorized recipients, and tracks responses. Participants who opt into SMS can respond directly.

> Planner: Hey Olivia! I'm Emma's AI wedding planner. Just checking whether you've ordered your bridesmaid dress yet.
>
> Olivia: Yes! It should arrive in about three weeks.
>
> Planner: Wonderful! I'll update Emma and check back with you once it's expected to arrive.

Record dress ordered and delivery pending, with source and follow-up. Emma does not need to participate in routine exchanges. Respect consent, opt-out, channel limits, and communication permissions. Escalate ambiguity or material issues to the couple.

### 21. Monitor readiness

Show participant-specific status, outstanding obligations, and next actions. Example: Sarah — dress received; Hannah — alterations complete; Olivia — awaiting delivery; Abigail — dress received; Michael — suit fitted; Daniel — fitting not confirmed.

> Planner: I'm still tracking Olivia's dress delivery and Daniel's suit fitting. Both have follow-ups scheduled.

Extend the same pattern to rehearsals, transportation, hair and makeup, attire measurements, and assigned responsibilities. Collect only necessary information and restrict its visibility. Do not assume the planner organizes private social events without delegation.

## Phase 7 — Invitations, guests, and RSVPs

*Approximately 2–4 months before the wedding.*

### 22. Finalize the guest list

Support manual entry and spreadsheet import, households, individual guests, plus-ones, children, event-specific invitations, addresses, and duplicate review. The couple decides who is invited; the planner organizes and identifies missing information. Preserve existing responses and manual corrections on reimport.

### 23. Send invitations

Prepare invitations consistent with the wedding aesthetic. Connect them to the website and personalized RSVP links. Preview content and recipients; support authorized digital delivery or printable export. Track delivery separately from attendance. Allow correction and reissue without duplicate guests.

### 24. Guest-facing RSVP and concierge

**Illustrative RSVP:** Welcome, the Thompson family! Kindly reply by August 18. Joyfully accepts / Regretfully declines. Collect responses per invited individual, relevant meal choices (herb-roasted chicken, braised short rib, vegetarian entrée), and optional dietary requirements. Hide meal questions for declined guests. Confirm submission and provide a secure correction path.

The optional guest concierge answers questions about parking, attire, accommodations, schedule, and other approved guest-facing information. It cannot access private budget, vendor correspondence, other guests' data, or internal discussions. If information is unknown, say so and route questions appropriately.

### 25. Actively manage responses

Show response counts, attendance, declines, and unanswered invitations. Example: 96 of 140 invited individuals responded; 88 attending, eight declined, 44 awaiting response. Estimated attendance and actual invitations are distinct.

> Planner: I've prepared reminders for the outstanding guests. I'll also collect the remaining meal selections before your caterer's final headcount deadline.

With authorization, send reminders and track replies. Recheck eligibility immediately before sending to avoid chasing someone who already responded. Recognize dependencies between guest counts, catering, rentals, transportation, seating, and budget. Prepare vendor-ready counts only when appropriate and flag unresolved responses.

## Phase 8 — Finalizing the wedding

*Approximately 1–2 months before the wedding.*

### 26. Generate seating proposals

> Emma: Keep our college friends together, seat the grandparents away from the speakers, and make sure my divorced parents aren't at the same table.

Use confirmed attendance, table capacities, venue layout, accessibility needs, and explicitly supplied constraints. Use a deterministic constraint solver where appropriate; surface infeasibility instead of silently violating requirements. Show an editable floor plan with tables, seats, dance floor, DJ, and sweetheart table where applicable. Support list-based editing for accessibility and mobile use.

Preserve pinned assignments and manual moves when regenerating. Explain unresolved conflicts. After approval, prepare seating lists, place cards, and authorized meal summaries. Do not expose sensitive reasons for seating decisions to guests or vendors.

### 27. Reconcile the final budget

**Illustrative financial view:** original budget $25,000; projected final cost $24,250; paid $16,800; remaining $7,450; projected under budget $750. Upcoming payments: venue $4,000 August 19; photography $1,450 September 4; catering $2,000 September 11.

Distinguish estimates, commitments, paid amounts, outstanding balances, and unallocated budget. Calculate using application code and appropriate currency precision. Included deposits are not additional costs. Show unresolved taxes, fees, and charges. Remind the couple of obligations, but never claim a payment was made without evidence or execute one without explicit authorization.

### 28. Generate the wedding-day timeline

Combine contract terms, venue access, setup and teardown, hair/makeup, photography coverage, travel, ceremony, reception, and cultural or family events. Support multiple locations and local time zones. Distinguish suggested times from confirmed constraints.

| Time | Event | Location or owner |
|---|---|---|
| 8:00 AM | Hair and makeup | Bridal suite |
| 10:30 AM | Venue setup | Decor and rental teams |
| 11:00 AM | Photographer arrives | Getting-ready photographs |
| 1:00 PM | First look | Estate garden |
| 2:00 PM | Wedding party photographs | Garden and terrace |
| 3:30 PM | Guest arrival | Ceremony entrance |
| 4:00 PM | Ceremony | Outdoor garden |
| 5:00 PM | Cocktail hour | Terrace |
| 6:00 PM | Reception and dinner | Reception hall |
| 7:30 PM | First dance and speeches | Dance floor |
| 10:00 PM | Send-off | Main entrance |

This is a proposed example, not an automatically valid schedule. Flag conflicts, such as eight hours of photography coverage versus eleven hours requested, or setup before venue access. Preserve fixed events and manual edits. Explain proposed resolutions and affected participants before approval.

## Phase 9 — The final weeks

*Approximately 7–30 days before the wedding.*

### 29. Transition to final preparation mode

The home screen shifts from discovery and inspiration to operational readiness. Example: 14 days to go; venue walkthrough complete; catering counts confirmed; photography timeline confirmed; wedding party attire confirmed; seating approved; florist delivery awaiting confirmation; shuttle schedule pending.

> Planner: I'm following up with your florist and transportation company. Everything else is on track.

Only say this if evidence supports it. Prefer concrete readiness requirements and blockers over arbitrary percentages. Surface urgent decisions, due payments, missing confirmations, and dependencies. Make routine follow-through visible without overwhelming the couple.

### 30. Final vendor confirmations

Within authorized permissions, confirm arrival times, delivery instructions, remaining balances, contacts, setup needs, and service expectations. Compare replies against contracts and approved schedules. Flag inconsistencies and ask focused questions. Track confirmed, pending, and unresolved items separately. Provide a manual fallback for unsupported communication channels.

### 31. Personalized itineraries

Generate role-specific views of one versioned master schedule, rather than independently maintained documents.

| Recipient | Relevant information |
|---|---|
| Each partner | Preparation, photography, ceremony, personal responsibilities |
| Bridesmaids/groomsmen or other attendants | Attire, arrival, preparation, assigned tasks |
| Photographer | Shot list, locations, coverage schedule |
| Caterer | Approved headcount, necessary dietary needs, service times |
| Florist | Delivery, setup, collection |
| DJ/band | Announcements, music cues, reception schedule |
| Coordinator | Operational schedule, contacts, responsibilities |
| Guests | Approved public event and travel details |

Preview and authorize sharing. Minimize personal information. Offer printable and downloadable versions with timestamps. When the master schedule changes, identify affected recipients and distribute approved revisions, not unrelated updates.

### 32. Prepare contingency plans

Review relevant risks: weather, vendor delays, transport, access, and schedule conflicts. For an outdoor wedding, use the venue's confirmed rain plan and reliable forecast information when available. Propose revised layouts or schedules and identify affected people. Do not invent a venue contingency or claim to monitor weather without a configured mechanism. Consequential changes require couple or designated coordinator approval.

## Phase 10 — Wedding day

### 33. Enter wedding-day mode

On the wedding's local date, prioritize a mobile-friendly day-of experience. Allow manual access before the date for rehearsal and preparation.

**Illustrative screen:** “It's your wedding day.” Warm, minimal greeting. Happening now: hair and makeup, 8–11 AM, bridal suite. Up next: photographer arrives, 11 AM. Quick access to Today's schedule, Important contacts, Wedding party, Ask your planner. Display actual schedule status only when supported by reports; otherwise label events scheduled, not on time or completed.

Allow the couple to designate a trusted human coordinator or helper with limited, revocable permissions. Route routine operational updates to that person according to preferences. Provide an offline-readable saved schedule and contacts with last-sync time, plus printable backup. The couple should barely need to open the app.

### 34. Live coordination

**Illustrative coordinator view:** 1:42 PM; hair/makeup, photographer arrival, and first look reported complete; wedding party photos expected to run 20 minutes late; guest arrival 3:30 PM; ceremony 4 PM.

> Planner: Wedding party photos are running behind. We may be able to shorten the planned photography break without moving the ceremony. Review the proposed adjustment.

The coordinator records actual events or delays. The planner checks dependencies, travel, contractual limits, fixed events, and venue curfew; proposes changes and explains tradeoffs. The authorized human approves consequential revisions. Notify only affected recipients within permissions and track delivery. Never silently move a hard constraint or assume people received an update. Keep schedule versions and a clear audit trail. AI cannot physically direct vendors or replace an on-site coordinator.

### 35. Guest website on wedding day

Guests continue using the site for directions, parking, schedules, transportation, and approved FAQs. Publish approved guest-relevant changes promptly, while keeping private operational details private. Do not broadcast changes that are still proposals. After the day, preserve the final schedule, documents, decisions, and financial records; offer export and appropriate data retention controls.

## How the application evolves

| Stage | Primary home focus | Planner responsibility |
|---|---|---|
| Newly engaged | Vision, budget, roadmap | Understand and organize |
| Early planning | Vendor discovery | Research and communicate |
| Mid-planning | Bookings, design, website | Execute and track |
| Guest planning | Invitations, RSVPs, wedding party | Coordinate people |
| Final months | Seating, payments, logistics | Resolve outstanding details |
| Final weeks | Readiness and confirmations | Verify arrangements |
| Wedding day | Live schedule and contacts | Support execution |

Adapt to actual wedding progress rather than a rigid countdown. A couple joining late should immediately see the relevant experience.

## The recurring interaction loop

1. Couple delegates an outcome: “Find our caterer.”
2. Planner understands context: budget, date, guests, preferences, existing decisions.
3. Planner executes authorized work: research, communicate, follow up, organize.
4. Planner returns a decision-ready result: qualified options, evidence, tradeoffs, unknowns.
5. Couple approves, corrects, chooses, or redirects.
6. Wedding records update: budget, timeline, tasks, vendor, obligations.
7. Planner continues any remaining follow-through and proactively identifies the next useful action.

This is the primary product loop across every domain. Do not turn the steps into a wizard the couple must manually orchestrate. A delegated outcome may span days, multiple sessions, and external waiting periods. The underlying system must persist state and resume reliably.

## Reactive and proactive planner behavior

| Reactive request | Proactive counterpart |
|---|---|
| Find me a photographer | It's time to start looking for photographers |
| How much do we owe the venue? | Your venue payment is due next Friday |
| Do the bridesmaids have their dresses? | Two haven't confirmed; here's the follow-up plan |
| What's our final guest count? | Your caterer needs the final count in five days |
| Create our wedding timeline | I've gathered your vendor schedules and prepared a proposal |
| Are we ready? | Everything confirmed except the florist's delivery time (if supported) |

Proactivity is driven by real deadlines, incoming events, scheduled checks, and recorded state, not an always-running language model or fabricated activity. Respect notification preferences, quiet hours, communication authorization, and escalation rules.

## Cross-cutting experience requirements

- **Memory:** wedding-scoped confirmed facts, preferences, exclusions, decisions, sources, unknowns, and corrections. Explicit corrections supersede older inferences. Do not ask the same question repeatedly.
- **Trust:** distinguish researched, estimated, quoted, confirmed, proposed, approved, sent, delivered, booked, and paid. Evidence is accessible where consequential. Never invent progress or external results.
- **Delegation:** every major planning area offers a natural way to hand off an outcome. Show what is happening, who is waiting, next action, and any required decision. Provide honest recovery when blocked.
- **Human control:** scoped permissions for routine external actions; explicit authorization for binding commitments and payments. Recipient consent and opt-outs apply. Show previews for consequential actions.
- **Shared workspace:** both partners see consistent state. Preserve manual edits, prevent duplicate side effects, detect stale proposals, and record who approved changes.
- **Privacy:** server-enforced wedding membership, private files, least-privilege guest/vendor/helper access, revocation, secure links, and data minimization. Treat external content as untrusted.
- **Design:** premium consumer wedding service, warm understated palette, elegant typography, generous whitespace, thoughtful imagery, accessible controls, responsive layouts. Avoid excessive AI branding, technical status labels, and enterprise CRUD-first navigation. Visual examples in this document are direction, not fixed pixel specifications.
- **Reliability:** durable objectives, event-driven follow-through, retries, cancellation, recovery, and honest partial success. Deterministic calculations and permissions; AI for interpretation, research, planning, and communication. Clearly distinguish fictional development fixtures from live results.

## Implementation guidance for coding agents

This is the customer experience source of truth, not an instruction to build every feature in one session. Read AGENTS.md, architecture, roadmap, and handoff before coding. Inspect the actual repository. Preserve working authentication, shared membership, durable worker, API, migrations, and tests unless a justified change is required. Redesign unsuitable customer-facing screens rather than preserving them for convenience.

Start by making the onboarding, first plan, and home experience feel like meeting a planner. Then deliver the first real delegated vendor objective (photography is the current proposed implementation priority), followed by quote comparison, booking and obligations, authorized outreach and follow-through, broader vendor workflows, design and website, wedding party, guests, final preparations, and wedding-day support. The roadmap may change; the product promise should not.

For each increment, demonstrate the experience in a browser with realistic fictional data and test relevant live integrations separately. Report what is implemented, what is verified, what remains simulated, and what is blocked. Do not build dead buttons or claim future capabilities are already available.

Before implementing a feature, answer:

- Where does it appear in this customer journey?
- What outcome is the couple trying to delegate?
- What does the planner already know?
- What work can the planner actually perform?
- What information or authorization is missing?
- What happens when the couple leaves?
- What meaningful result will they return to?
- How does that result update the rest of the wedding?

## Definition of success

The couple spends their engagement expressing their vision, delegating work, reviewing options, making personal decisions, and enjoying the experience. The planner handles the research, emails, follow-ups, document organization, record updates, coordination, deadlines, and reconciliation that would otherwise consume their time.

Measure successful delegated outcomes, meaningful progress without customer intervention, decision turnaround, reduced administrative effort, and trustworthiness. Do not optimize primarily for chat volume, screen time, or checklist completion.

**The measure of success isn't how often a couple opens the app. It's how much wedding planning gets accomplished without them having to open it.**
