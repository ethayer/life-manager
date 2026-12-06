# Life Manager: design brief

Dec 6, 2026 · Erik

## Purpose and feel

Sage (working name; the project is Life Manager) is a calm task manager that makes life feel less overwhelming. It runs on iPhone as a web app added to the Home Screen, so it needs no Apple developer account, and as a responsive web app on desktop and tablet.

Design principles:

- **Show less at once.** The day comes first; everything else is one tap away.
- **Gentle, never alarming.** Overdue is shown honestly but softly: no red badges, no piling counters.
- **Easy to let go.** Every task can be dismissed or put On Hold in one or two taps, without guilt or deletion.
- **Nature as a mood, not a theme park.** Forest, water, sky and stone all belong; colors, light and motion carry the feel rather than illustrations everywhere.
- **Kind words.** Affirmations, gentle reminders and empty states that say "that's enough for today".

## Words

The app uses a small, consistent vocabulary. The word "snooze" never appears.

| Term | Meaning |
| --- | --- |
| Task | Something to do. Has a category, optional tags, priority, optional due date, optional repeat, and optional sub-tasks. |
| Sub-task | A step inside a task, checked off on its own. |
| Category | Top-level grouping (Home, Health, Work) that works as a list. One category per task. |
| Tag | A free label across categories (errand, 5-minutes, outdoors). A task can have many. |
| Priority | High, Medium or Low. |
| On Hold | A task set aside, either until a chosen time or with no end date. It leaves the day view but is never deleted. |
| Overdue | Past its due date and not done. Shown gently, with quick ways to finish, dismiss or put On Hold. |
| Dismiss | Not a separate feature: On Hold covers it. A one-tap "Tomorrow" button is a shortcut for On Hold until tomorrow. |

## Core features

Version 1 covers everything a single person needs to run their tasks; households come later.

**Tasks and sub-tasks**

- Title, notes, category, tags, priority (High / Medium / Low), optional due date and optional time. A time is off by default and takes up no room unless set; "No due date" is a filter option.
- Sub-tasks as a simple checklist inside the task, with no due dates. A task shows progress like "2 of 5"
- Tasks should support notes and attachments.  It should support conversations for families, or talk to yourself as an individual.  WYSIWYG editor.  We will have to explore the task model in depth.

**Repeating tasks**

- **On a schedule** (every Monday, the 1st of the month, every year on May 3): finishing late puts the task back on schedule. Due Monday and done Wednesday means the next due date is the following Monday.
- **Every N days, weeks, months or years** ("change the kitty litter every 3 days"): the next due date counts from when it was finished. Done on day 4 means due again 3 days after that.
- On Hold doesn't change the schedule: the task returns, and the next check-off sets the next date by the rules above.

**On Hold, with a fly-out of levels**

One tap on a task opens a fly-out with these choices:

1. Later today
2. Tomorrow
3. This weekend
4. Next week
5. Pick a date
6. Hold with no end date

A task on hold with a date returns quietly on that day. A task held with no end date rests in the On Hold group at the bottom of its category (or goal) until you bring it back. There is no separate On Hold page.

**Overdue, gently**

- Overdue tasks appear in a soft "Still waiting" group on the day view, not in red.
- Each offers three quick actions: Done, Tomorrow, On Hold.

**Completed tasks**

- Finished tasks stay visible for the day in a Completed section, placed below the fold and rendered lighter so it never competes with what's left.

**Today learns your order**

Today is a list you sort by dragging. Each time you reorder it, the app remembers where each task landed and uses that to lay out tomorrow, so sorting takes less time each day.

- **Tasks you've placed before** (most repeating tasks) return near where you usually put them. Recent days count more than old ones, so habits can change.
- **New tasks** start where tasks from the same category usually sit, then by priority.
- **Your order wins.** A drag always overrides the suggestion for that day, and becomes part of what the app learns.
- **No black box.** A quiet "Sorted from your habits" line with a one-tap "Sort by priority instead".

**Deleting gently**

- Deleting moves a task, goal or category to the **Archive**, where it can be restored for 30 days. The word "Trash" never appears.
- Items older than 30 days leave the Archive and can no longer be restored from the app, but they stay in cold storage in the database, attachments included.

**Categories and tags**

- The app ships with editable default categories: Home, Health, Work, Money, People, Errands, Self.
- Users can rename, recolor, reorder or delete categories, and create tags freely.

Categories and goals are the app's two kinds of list: opening either one shows its tasks as a list.

## Goals

A goal is something you are working toward, with tasks attached that move it forward. Goals have no dates of their own: the attached tasks carry the due dates.

- **A goal has** a title, a short "why it matters", a category and an optional note.
- **Tasks attach to goals.** A task can belong to one goal or none. A goal can have many tasks, including repeating ones ("walk 3 times a week" toward "Run a 5K").
- **Progress is gentle.** A goal shows how many attached tasks are done, as a soft ring or growing plant, never a score.
- **Dates are edited in one place.** The goal view lists every attached task with its due date, each editable inline, so a plan can be reshaped without opening each task.
- **Goals can go On Hold** like tasks, with the same fly-out, and their tasks rest with them.
- **Ownership** follows the same rule as categories: a goal belongs to a user or to the household.

## Screens

Five screens cover version 1, with Today as home.

| Screen | What it shows |
| --- | --- |
| Today (home) | A time-aware greeting and affirmation; the day at a glance as a sortable list that learns your order; gentle reminders; "Still waiting" for overdue tasks; category cards to drill into; a lighter Completed section below the fold. |
| Category | A list of all open tasks in one category, grouped by Today, Upcoming and Someday, with tag filters. |
| Goals | Each goal with its progress and next due task. Opening one lists its tasks with every due date editable inline. |
| Task detail | Title, category, tags, priority, goal, due date, repeat and sub-tasks; a rich-text notes area with attachments; a conversation thread. Tomorrow and On Hold at the bottom. |
| Settings | Categories, tags, affirmations, theme, sign-in and 2FA, export and import. |

Navigation is a bottom bar with Today, Categories, Goals and Settings, plus a floating add button for quick capture (title and category only, details later).

## Affirmations and reminders

The app speaks kindly and knows what time it is.

- **Buckets.** Affirmations and phrases live in buckets such as greetings, encouragement, rest and celebration.
- **Defaults you own.** The app ships with a written set in each bucket. Every phrase can be edited, deleted or added to.
- **Simple rules.** A small rules engine picks a phrase by time of day (morning, afternoon, evening, late night), season, and the state of your day (a light day, a full day, everything done).
- **Reminders are in-app by default.** Phone notifications come later as an opt-in setting.

## People and households

Version 1 feels like a single-person app, but the data is shaped for households from day one so nothing needs rebuilding later.

- **Every user belongs to a household.** A solo user gets a household of one, created silently at sign-up and never shown.
- **Households are fully isolated.** No household can see or touch another household's data.
- **Two levels of ownership, never deeper.** A category, tag or task is owned either by one user (private) or by the household (shared).
- **Users live in their own bubble.** A user sees only their own items plus the household's shared ones. Another member's private categories and tags never appear.
- **Later: family members.** Inviting members, sharing a category or task with the household, and assigning a shared task to someone come in a later version.

## Look and stack

The look is Material Design through MUI, themed toward Material 3, with plenty of pure white, light sage as the main background, and Phosphor icons instead of MUI's defaults.

**Palette** (hex values confirmed by Erik; more shades get added as needed; the reference image guides color only, not shapes)

| Color | Strong | Light | Feel |
| --- | --- | --- | --- |
| Sage green | #7A9677 | #E7EFE2 | Fresh, natural, calming. Primary. |
| Warm cream | #D7B781 | #F3EAD7 | Soft, welcoming, peaceful |
| Soft blue | #91AFB0 | #E7EEF0 | Airy, refreshing, gentle |
| Dusty rose | #DAA99B | #F2E2DE | Cheerful, warm, comforting |

**Themes** (three, with switcher copy)

| Theme | Switcher label | One-line description |
| --- | --- | --- |
| Default | Meadow | Light sage and white, like a calm morning outside. |
| Dark | Evening | Deep greens and soft light for the end of the day. |
| Secondary | Shoreline | Soft blue and warm cream, airy and still. |

**Typography**: [Newsreader](https://fonts.google.com/specimen/Newsreader) (serif) for page titles, section headings and the greeting; [Inter](https://fonts.google.com/specimen/Inter) (sans) for subheads, body, labels and buttons. Both are free Google Fonts, self-hosted with the app.

| Role | Font | Size (phone / desktop) |
| --- | --- | --- |
| Greeting | Newsreader 400 | 32 / 40 |
| Page title | Newsreader 400 | 28 / 32 |
| Section heading | Newsreader 500 | 20 / 22 |
| Subhead, labels, buttons | Inter 500 | 15 |
| Body | Inter 400, line height 1.5 | 16 |
| Small, metadata | Inter 400 | 13 |

**Phone and web layouts**

- Phone (under 600 px): one column, bottom navigation bar, round add button, bottom sheets for quick choices.
- Tablet and desktop (600 px and up): left navigation rail with Search, content centered at about 720 px, popover menus instead of sheets.
- Desktop (1024 px and up): task detail opens in a right-side panel next to the list.

**Stack**

| Layer | Choice |
| --- | --- |
| Front end | React with Vite, MUI themed toward Material 3, Phosphor icons, a WYSIWYG editor for notes, installable PWA |
| Back end | NestJS API in a Docker container |
| Database | SQLite in a mounted volume via TypeORM; Postgres later if households grow |
| Live updates | Server-Sent Events from server to app; changes sent as normal API requests |
| Hosting | Erik's home server, on his own domain, behind Nginx Proxy Manager with Let's Encrypt certificates |
| Sign-in | Password with optional 2FA; passkeys if possible; magic link to sign up a new household; QR code sign-in for child accounts later |
| Attachments | Stored on the server in a data directory, like a small local object store, mounted separately from the database so an admin can put it on a large HDD while the database stays on the fast SSD |

Motion stays slow and gentle: tasks fade and settle when completed rather than snapping away.

## Data model

Task is the center of the app. Every row carries a household id, so households never see each other, and an owner user id, where empty means shared with the household.

```mermaid
erDiagram
    Household ||--o{ User : has
    Household ||--o{ Category : owns
    Household ||--o{ Goal : owns
    Household ||--o{ Tag : owns
    User ||--o{ Task : owns
    Category ||--o{ Task : "in one category"
    Goal |o--o{ Task : "toward a goal"
    Task }o--o{ Tag : "many tags (TaskTag)"
    Task ||--o{ SubTask : has
    Task ||--o{ Attachment : has
    Task ||--o{ Message : has
    Task ||--o{ Completion : has
    Task ||--o{ DayPlacement : has
    Task ||--o{ TaskRequest : "asked of"
```

Categories, goals and tags group tasks; sub-tasks, attachments, messages and completions hang off a single task.

### Task

| Field | Type | Notes |
| --- | --- | --- |
| id | uuid | |
| householdId | uuid | Always set; every query filters on it |
| ownerUserId | uuid, optional | Empty = shared with the household |
| assigneeUserId | uuid, optional | For households later |
| categoryId | uuid | One category per task |
| goalId | uuid, optional | One goal or none |
| title | text | |
| notes | rich text | Stored as the editor's JSON, so it can render anywhere |
| priority | high, medium, low | Default medium |
| dueDate | date, optional | |
| dueTime | time, optional | Off by default; shown only when set |
| status | open, done, onHold | |
| holdUntil | date-time, optional | Set = returns then; empty while on hold = held with no end date |
| repeatMode | none, schedule, interval | |
| repeatRule | text, optional | Schedule repeats as a calendar rule (RRULE): every Monday, the 1st of the month |
| repeatEvery, repeatUnit | number + day, week, month, year | Interval repeats: every 3 days |
| completedAt | date-time, optional | One-off tasks only |
| sortOrder | number | Manual order inside a list |
| createdAt, updatedAt, deletedAt, coldStoredAt | date-time | deletedAt = in the Archive, restorable for 30 days; coldStoredAt = past 30 days, hidden but kept in the database |
| version | number | Goes up on every change; the app uses it to stay in sync over SSE |

**How a repeating task moves forward.** A repeating task is a single row. Checking it off writes a Completion row and moves dueDate:

- Schedule: to the next rule date after the day it was done. Due Monday, done Wednesday → next Monday.
- Interval: to the completion date plus the interval. Every 3 days, done on day 4 → day 7.

On Hold only sets status and holdUntil. It never touches dueDate, so the task keeps its place in the schedule.

### Around the task

| Model | Key fields | Notes |
| --- | --- | --- |
| Sub-task | taskId, title, done, sortOrder | A simple checklist inside the task; no due dates |
| TaskTag | taskId, tagId | Links tasks and tags, many to many |
| Attachment | taskId, uploadedBy, fileName, mimeType, sizeBytes, storageKey, sha256 | The file lives in the data folder at storageKey; the database holds only this record |
| Message | taskId, authorUserId, body (rich text), createdAt, editedAt | The task's conversation; for one person, notes to self |
| Completion | taskId, completedBy, completedAt, dueDateWas, checkedByUserId (optional) | History for repeating tasks and gentle stats; checkedByUserId lets a parent confirm a child's chore in phase 2 |
| DayPlacement | userId, taskId, date, position, listSize | Where you put each task on Today, saved after you sort. A weighted average of recent placements orders the next day |
| TaskRequest | taskId, fromUserId, toUserId, status (asked, accepted, declined, withdrawn), message, replyMessage, createdAt, respondedAt | Phase 2. One row per ask to take on a task; on accept, the task's assigneeUserId is set. Built in now so delegation needs no rework |

### Other models

| Model | Key fields | Notes |
| --- | --- | --- |
| Household | name, createdAt | A solo user gets a household of one |
| User | householdId, displayName, email, passwordHash, role (adult, child), totpSecret, timezone, theme | Timezone drives due dates and greetings |
| Passkey | userId, credentialId, publicKey, createdAt | Added if passkeys make version 1 |
| Category | householdId, ownerUserId, name, icon (Phosphor name), color, sortOrder | Defaults are copied in at sign-up, so they can be edited or deleted |
| Tag | householdId, ownerUserId, name, color | |
| Goal | householdId, ownerUserId, categoryId, title, why, notes, status (active, onHold, achieved), holdUntil | No dates of its own |
| Affirmation | householdId, ownerUserId, bucket, text, timesOfDay, seasons, enabled | Shipped defaults are copied in at sign-up, then fully editable |

## Phase 2: family (planned)

Family features come after version 1, but the data model already supports them, so nothing needs rebuilding.

**Chores for kids**

- A chore is an ordinary repeating task, owned by the household and assigned to a child account.
- Kids see their chores on their own Today, with simple, warm wording.
- A parent can optionally confirm a finished chore (the Completion's checkedByUserId).

**Asking someone to take on a task**

- Anyone in a household can ask another member to take on a task. The ask is a TaskRequest; the task only changes hands when it is accepted.
- Saying no is always fine, and the wording makes that clear. Asked: "Sam wonders if you could help with: Water the garden." Accept: "I've got it." Decline: "Not this time", with an optional kind note.
- The person who asked sees the reply gently ("Alex has this one" or "Alex can't take this one right now") and the task returns to them on a decline.
- An accepted task appears on the assignee's Today and in a "Shared with me" list, even though it lives in someone else's category. Nothing else of the owner's becomes visible.

**Already in the model for this:** household ownership, adult and child roles, assigneeUserId on Task, TaskRequest, and checkedByUserId on Completion.

## Details and edge cases

- **Email.** The server sends email through one SMTP service set by the admin, so every household gets mail from the same sender. It covers magic-link sign-up, password reset and 2FA recovery.
- **Offline.** The app keeps working offline and syncs when it reconnects. If the same item changed in both places, the most recent edit wins. While offline, a calm banner says so ("You're offline. Changes will sync when you're back.").
- **When today ends.** Today rolls over at midnight in the user's timezone. Something done at 3 AM counts for the new day.
- **Repeating tasks with sub-tasks.** When a repeating task moves to its next date, its sub-task checkboxes reset.
- **Backups.** No automatic backup scripts yet, but the setup is backup-friendly: the database file and the attachments folder live in two clearly named mounted volumes that can be copied while the app runs.
- **Search.** One search box finds tasks, sub-tasks, notes, messages, goals and categories. SQLite's built-in full-text search (FTS5) handles this, so no separate search server is needed; Postgres has its own full-text search if the database moves later.
- **First run.** A new user sees a short, kind welcome, the default categories ready to go, and gentle empty states ("Nothing here yet. That's a peaceful start.") instead of blank screens.

## Contrast check

The four strong palette colors are too light for text or for white labels, so text uses a darker shade of each and buttons use dark labels. The light tints pass easily with dark text.

| Pairing | Contrast | Result (4.5:1 needed for text) |
| --- | --- | --- |
| Dark text #1F2A1F on any light tint | 11.9 to 12.7 | Pass |
| Sage #7A9677 text on white | 3.3 | Fails for text; fine for icons and borders (3:1) |
| Cream, blue, rose strong colors as text on white | 1.9 to 2.3 | Fail; decorative use only |
| White label on sage button | 3.3 | Fail |
| Dark text #1F2A1F on sage button | 4.6 | Pass |
| Dark text on cream, blue, rose buttons | 6.4 to 7.8 | Pass |

Text shades to add to the palette (each passes on white and on light sage):

| Color | Text shade | On white | On light sage |
| --- | --- | --- | --- |
| Sage | #5C715A | 5.3 | 4.5 |
| Cream | #7A6849 | 5.4 | 4.6 |
| Soft blue | #5C6F70 | 5.3 | 4.5 |
| Dusty rose | #80635B | 5.5 | 4.6 |

The app also honors the phone's Reduce Motion setting, replacing fades and settles with simple cross-fades.

## Open questions

None right now. All earlier answers are folded into the sections above.

---

Living version: [Life Manager: design brief](https://claude.ai/artifact/FeyiuuQjy81V6khsJLQwrh)
