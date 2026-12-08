# Stitch screen prompts

How to use these (so Stitch doesn't run ahead):
1. Don't paste DESIGN.md into the chat prompt. Load it as a design system instead: in the Stitch project, open the Design System panel (some guides describe it as Settings, then Design System, then Import DESIGN.md) and import or paste the file there. Menu names may differ slightly in your version.
2. Check the summary Stitch shows after import: colors, Newsreader and Inter, corner radius, spacing. Fix anything it misread before generating.
3. Set it as the project's default design system. It only applies to screens generated after that, so do this before the first prompt.
4. Generate one screen per prompt, in the order below. Copy each heading line too, since it carries "Generate only this one screen.", which stops Stitch from inventing the rest of the app.
5. Do the phone version first. When you're happy with it, paste the desktop prompt for the same screen.
6. Fix one thing per follow-up prompt and end it with "Don't change anything else."
7. Watch for habits to undo: red overdue states, count badges, white text on sage buttons, Material icons, all-caps labels.

Short reminder to paste at the start of each prompt (the design system carries the details):

> Sage, a calm, nature-inspired task manager. Use the project's design system exactly. No red, no badges, no alarming language.

---

## 0. Landing page and sign-in

**Desktop (1440 x 900). Generate only this one screen.**
The public landing page for Sage, a calm, nature-inspired task manager. It should feel like a quiet morning: lots of light sage and white space, one clear action.

- Header, max width 1200 px: on the left the logo mark (a single soft sage leaf with a pale midrib, inside a white rounded square) followed by the logotype "Sage" in Newsreader, medium weight, about 30 px. On the right, a text link "How it works" and a white rounded "Sign in" button.
- Left column (about 60 percent): a small sage-text eyebrow "A calm task manager", then the headline "A calmer way to hold your day." in Newsreader, about 64 px, regular weight, tight line height. Below it one paragraph in Inter, 19 px, secondary ink: "Sage shows you only what matters today, lets the rest wait without guilt, and learns how you like your day to flow."
- Under that, three short points, each with a small Phosphor light icon in a white circle: "Just today." (sun icon) "A short, sortable list for the day, with everything else one tap away." / "Let things rest." (leaf icon) "Put anything On Hold until later, or until you're ready." / "Made for households." (users icon) "Start on your own, and invite family when you're ready."
- Right column: a white sign-in card, 20 px corners, very soft large shadow, about 420 px wide. Heading "Welcome back" in Newsreader 32 px, subtext "Good to see you. Sign in to your day." Fields with visible labels: Email, Password (with a small "Forgot password?" link on the right of the label). A full-width sage #7A9677 "Sign in" button with dark ink #1F2A1F label. Below it an outlined "Sign in with a passkey" button with a key icon. A thin divider, then a cream-tint #F3EAD7 box: "New to Sage?" and "Start a household and we'll email you a link to set things up." with a "Get started" link.
- Footer in small secondary text: "One thing at a time is enough." on the left.
- No photos, no gradients, no illustrations beyond the leaf mark.

**Phone (iPhone, 390 x 844). Generate only this one screen.**
The same page on a phone, stacked in one column: the logo mark and "Sage" logotype centered at the top, the headline at about 40 px, the one-paragraph intro, then the sign-in card full width. The three points move below the card. Keep the sign-in button large (at least 48 px tall).

**Logo and logotype (optional, separate prompt). Generate only this one screen.**
A logo sheet for Sage on a light sage background: the leaf mark large in the center (a single rounded sage leaf, symmetrical, with a pale midrib and two small veins, inside a white rounded square), then the horizontal lockup (mark plus "Sage" in Newsreader), the wordmark alone in ink, and the mark in white on sage. Simple, flat, no gradients.

---

## 1. Today (home)

**Phone (iPhone, 390 x 844). Generate only this one screen.**
The home screen, called Today. It should feel like a calm start to the day, not a to-do pile.

- Top: the greeting "Good morning, Erik" in Newsreader display size, with today's date below in small Inter ("Sunday, December 6").
- Under it, an affirmation card on the cream tint #F3EAD7 with rounded corners: "One thing at a time is enough." A small Phosphor leaf icon on the left.
- A "Your day" row: a soft sage progress ring showing 3 of 7 done, and the text "3 of 7 done. You're doing fine."
- A quiet line in small secondary text: "Sorted from your habits", with a small text button on the right "Sort by priority".
- The main list in a white card, one row per task. Each row: a round outlined checkbox on the left, the task title in Inter 16, a small category chip below the title (category icon and name, tinted), an optional small time on the right only if the task has one, a subtle priority dot for High only, and a faint drag handle on the far right. Tasks:
  - "Pay electric bill" (Money, High)
  - "Water the garden" (Home)
  - "Call Mom" (People, 6:30 PM)
  - "Stretch for 10 minutes" (Health)
  - "Pick up prescriptions" (Errands)
- A separate rounded group on the dusty rose tint #F2E2DE titled "Still waiting" in Newsreader section size, with one task "Return library books" (from Thursday, shown in small text as "from Thursday"). Under it three small text buttons: "Done", "Tomorrow", "On Hold". No red, no warning icons.
- Further down, past the first screen, a lighter "Completed" section: two tasks with filled sage checkboxes and lighter text, "Make the bed" and "Take vitamins".
- Bottom navigation bar with Phosphor icons and labels: Today (selected), Categories, Goals, Settings. A round sage add button with a plus icon (dark ink) sits above the bar at the bottom right.

**Desktop (1440 x 900) Generate only this one screen.**
The same Today screen for a desktop browser.

- Left navigation rail, 240 px, white: app name "Sage" in Newsreader at the top, a "New task" button, then Today (selected), Categories, Goals, Search, Settings with Phosphor icons and labels. Below a divider, the list of categories with their icons: Home, Health, Work, Money, People, Errands, Self.
- Center column, max 720 px wide, on the sage background: the greeting, affirmation card, "Your day" progress row, the sortable task list, the "Still waiting" group and the lighter "Completed" section, all as described for the phone.
- Right panel, 400 px, white, showing the details of the selected task "Water the garden" (see the Task detail screen), so the list and details are visible together.

---

## 2. Task detail

**Phone Generate only this one screen.**
A full-screen task detail for "Change the kitty litter". Calm, roomy, easy to scan.

- Top bar: a back arrow on the left, a "..." menu on the right (menu holds "Move to Archive").
- Title "Change the kitty litter" in Newsreader page-title size, editable.
- A white card of field rows, each with a Phosphor icon, label and value:
  - Category: Home (house icon, sage tint chip)
  - Tags: chores, 5-minutes (small chips)
  - Priority: Medium (three-option segmented control: High, Medium, Low)
  - Due: Today. No time row appears, because no time is set; instead a small "Add a time" text button.
  - Repeat: "Every 3 days, counted from when it's done"
  - Goal: None (with "Add to a goal")
- A "Steps" card with a sub-task checklist showing "2 of 3": "Scoop the box" (done), "Refill litter" (done), "Take bag to bin" (not done). An "Add a step" row at the end.
- A "Notes" card with a rich-text area containing two short lines and a tiny formatting toolbar (bold, list, link) that appears only when focused.
- An "Attachments" row with one rounded photo thumbnail and an add tile.
- A "Conversation" card with one note-to-self message bubble: "Bought the unscented kind this time." and a message input at the bottom.
- Fixed at the bottom: two buttons side by side, "Tomorrow" (outlined) and "On Hold" (filled sage with dark ink label).

**Desktop Generate only this one screen.**
The same content as a 400 px right-side panel next to the Category list (screen 4), with a close button instead of the back arrow. Fields stack the same way. The bottom buttons stay pinned to the bottom of the panel.

---

## 3. On Hold choices

**Phone Generate only this one screen.**
A bottom sheet sliding up over the Today screen (which is dimmed behind it). Rounded top corners, white.

- Title "Set this aside" in Newsreader section size, and the subtitle "It'll come back when you're ready." in secondary text.
- The task name in a small chip: "Return library books".
- Six large tappable rows, each with a Phosphor icon on the left and a short hint on the right:
  - Later today (sun icon), hint "6:00 PM"
  - Tomorrow (sunrise/horizon icon), hint "Mon"
  - This weekend (tree icon), hint "Sat"
  - Next week (calendar icon), hint "Mon, Dec 14"
  - Pick a date (calendar-dots icon)
  - Hold with no end date (leaf icon), hint "Rest for now"
- A quiet "Cancel" text button at the bottom.

**Desktop Generate only this one screen.**
The same six choices as a small popover menu anchored to the "On Hold" button in the task detail panel, about 300 px wide, with the same icons and hints.

---

## 4. Categories

Categories are how people group their tasks: they browse them, make new ones, and filter by them. There are three screens: the index of all categories (4a), one category's tasks (4b), and new or edit category (4c). On desktop the category list in the left rail is the same index, so clicking a category there filters the center column.

### 4a. Categories (index)

**Phone (iPhone, 390 x 844). Generate only this one screen.**
The Categories tab: every category the person has, so they can pick one, add one, or tidy them up.

- Header: the title "Categories" in Newsreader, a small text button "Edit" on the right.
- A white rounded "New category" row at the top with a plus icon in a sage tint circle.
- Below it, one white card holding a list, one row per category. Each row: the category's Phosphor duotone icon in a circle tinted with the category's color, the name in Inter 16, a small secondary line with the open count and the next thing due, and a faint caret on the right. Rows:
  - Home (house icon, sage): "8 open · Next: Clean the gutters, Sat"
  - Health (heart icon, rose): "3 open · Next: Stretch for 10 minutes, today"
  - Work (briefcase icon, blue): "5 open · Next: Send the draft, Tue"
  - Money (coins icon, cream): "2 open · Next: Pay electric bill, today"
  - People (users icon, rose): "4 open · Next: Call Mom, today"
  - Errands (basket icon, cream): "3 open · Next: Pick up prescriptions, today"
  - Self (leaf icon, sage): "6 open · Nothing due"
- Under the card, in small secondary text, a quiet row "No category · 2 tasks" (shown only when some tasks have no category).
- No chips, no counts in badges, no colored backgrounds behind whole rows.
- Bottom navigation with Categories selected, and the round sage add button.

**Phone, edit mode. Generate only this one screen.**
The same Categories screen after tapping "Edit". The "Edit" button becomes "Done". Each row shows a drag handle on the right instead of the caret, and a small "More" (three dots) button that opens Rename, Change icon and color, and Archive. The "New category" row stays at the top. Nothing else changes.

**Desktop (1440 x 900). Generate only this one screen.**
Left rail as on Today, with Categories selected. The center column, max 720 px, shows the same header, the "New category" row, and the category list as a white card, with slightly more room for the next-due line. The right panel shows a calm empty state: a small leaf icon and "Choose a category to see its tasks."

### 4b. One category's tasks

**Phone (iPhone, 390 x 844). Generate only this one screen.**
The page you reach by tapping "Home" in the Categories list.

- Top bar: a back arrow labelled "Categories", and on the right a "More" (three dots) button for Rename, Change icon and color, and Archive.
- Header: the house duotone icon in a sage tint circle, the title "Home" in Newsreader, and "8 open tasks" in small text.
- One small outlined "Filter" button with a funnel icon on the right of the header row (no chip row). When filters are on, the button reads "Filter · 1" in sage text.
- Three groups, each with a Newsreader section heading, using the same task row style as Today (no category chip, since every task here is Home):
  - Today: "Water the garden", "Change the kitty litter"
  - Upcoming: "Clean the gutters" (Sat), "Replace air filter" (Dec 15), "Wash the car" (Dec 18)
  - Someday: "Paint the fence", "Organize the shed", "Fix the squeaky door" (no dates)
- An "On Hold" group below them, with the line "Resting until you're ready." in small secondary text. Rows are slightly lighter, each with a small note and a "Bring back" text button: "Clean out the attic" (back Dec 14), "Build a raised bed" (no end date). Tasks on hold only appear here, never on Today.
- A lighter "Completed" section at the bottom, collapsed, reading "3 completed".
- Bottom navigation with Categories selected. The add button adds a task already set to Home.

**Phone, filter sheet. Generate only this one screen.**
The same Home page with a bottom sheet open from the Filter button. Sheet title "Filter" in Newsreader. Sections with plain labels: Tags (selectable tags: chores, outdoors, 5-minutes), Priority (High, Medium, Low), Due (Any, Has a due date, No due date). Show (Open, On Hold, Completed), with Open and On Hold selected. At the bottom a text button "Clear" and a sage "Show 3 tasks" button with dark ink label. This same sheet, with an extra Category section, is used to filter Today and Search.

**Desktop (1440 x 900). Generate only this one screen.**
Left rail with Home selected in the categories list (below the main navigation). Center column with the same header, Filter button and groups. Right panel open on "Clean the gutters".

### 4c. New or edit category

**Phone (iPhone, 390 x 844). Generate only this one screen.**
A bottom sheet over the Categories list, titled "New category" in Newsreader.

- A large preview of the category icon in its tinted circle, with the name below it as you type.
- Name field with a visible label, filled with "Garden".
- "Icon": a grid of about 16 Phosphor duotone icons leaning toward nature and everyday life (house, leaf, plant, flower, tree, sun, moon, heart, briefcase, coins, basket, users, book, paw print, car, sparkle). The plant icon is selected with a sage ring.
- "Color": four round swatches, sage, cream, soft blue, dusty rose, with sage selected.
- Buttons at the bottom: a text "Cancel" and a sage "Add category" button with dark ink label.
- When editing an existing category the title is "Edit category", the button reads "Save", and a quiet "Archive this category" text button sits at the bottom with the note "Its tasks stay safe and move to No category."

**Desktop (1440 x 900). Generate only this one screen.**
The same form as a centered dialog, about 480 px wide, over the Categories index.

---

## 5. Goals

**Phone, goals overview Generate only this one screen.**
- Page title "Goals" in Newsreader.
- White cards, one per goal, each with the category icon, the goal title in Newsreader section size, a short "why it matters" line in secondary text, a soft sage progress ring and the next due task:
  - "Run a 5K" (Health), "To feel strong again", 4 of 9 done, next: "Easy run, 20 minutes" Tue
  - "Organize the garage" (Home), "So I can park inside this winter", 1 of 5 done, next: "Sort the tool bench" Sat
  - "Save for a trip" (Money), "Lisbon next spring", 2 of 6 done, next: "Move $100 to savings" Dec 15
- Bottom navigation with Goals selected.

**Phone, one goal open Generate only this one screen.**
- "Run a 5K" header with its why line and progress ring.
- Its tasks as a list, each row showing the due date as an editable chip that opens a date picker inline: "Easy run, 20 minutes" (Tue, repeats every 2 days), "Buy running shoes" (done), "Stretch for 10 minutes" (daily), "Long run, 4 km" (Sat), "Sign up for the race" (no date).

**Desktop Generate only this one screen.**
Left rail with Goals selected. A two-column grid of goal cards in the center. Clicking a goal opens its task list in the right panel with inline date editing.

---

## 6. First run

**Phone, welcome Generate only this one screen.**
- Full-screen, light sage background, plenty of space.
- A soft leaf illustration made of simple shapes, small, near the top.
- "Welcome." in Newsreader display size, then "Let's make a little room to breathe." in Inter.
- "Your categories" with the defaults as editable chips: Home, Health, Work, Money, People, Errands, Self, plus an "Add" chip.
- One filled button at the bottom: "Start my day" (dark ink label).

**Phone, empty Today Generate only this one screen.**
- The Today layout with the greeting and affirmation, and in place of the list a calm empty state: a small Phosphor plant icon and "Nothing here yet. That's a peaceful start." with a text button "Add a first task".

**Desktop Generate only this one screen.**
The welcome as a centered 560 px white card on the sage background.

---

## 7. Search and offline

**Phone, search Generate only this one screen.**
- A rounded search field at the top with the query "garden".
- Results grouped with small headings: Tasks ("Water the garden", "Plan the spring garden"), Steps ("Buy garden gloves" in "Spring prep"), Notes ("...tomatoes did well in the back garden..." with the match highlighted in a sage tint).

**Phone, offline Generate only this one screen.**
The Today screen with a slim soft blue banner at the top: a cloud icon and "You're offline. Changes will sync when you're back." No warning colors.

**Desktop Generate only this one screen.**
Search as a command-style overlay centered at the top of the window, results grouped the same way.

---

## 8. Repeat picker

What this fixes: the current picker anchors a monthly repeat to whatever day it happens to be, and its explanations ("If you finish late, the next one stays on the schedule", "Some time after it's done", "The next date counts from the day you finish it") make people stop and think. The new picker should say what will happen in plain words and show the next few dates, so nobody has to work it out.

Two kinds of repeat, named by what the person is thinking:
- **On set dates**: the calendar decides. Rent on the 1st, bins every Tuesday. Finishing late doesn't move the next one.
- **After I finish it**: the last time decides. Change the litter 3 days after I last did it. Haircut 6 weeks after the last one.

Copy to use (replaces the old lines):
- Options: "Doesn't repeat", "On set dates", "After I finish it".
- Under "On set dates", no explanation line. Instead a preview: "Next: Thu, Jan 15 · Sun, Feb 15 · Sun, Mar 15".
- Under "After I finish it": "Each time you finish, the next one is due 3 days later."
- First one (after I finish it only): "First one due" with three choices, "Today", "In 3 days" (follows the number and unit), and "Pick a date".
- Monthly: "On day 31" shows a small note "In shorter months, it falls on the last day."
- Summary shown back on the task: "Every month on the 15th", "Every month on the first Saturday", "Every month on the last day", "Every 2 weeks on Mon and Thu", "3 days after you finish it".

**Phone (iPhone, 390 x 844). Generate only this one screen.**
A bottom sheet titled "Repeat" in Newsreader section size, over the task detail for "Pay rent" (screen 2), dimmed behind it. White sheet, 20 px top corners, small grab handle.

- A three-option segmented control at the top: "Doesn't repeat", "On set dates" (selected), "After I finish it".
- An "Every" row: a small number stepper showing 1 (minus and plus buttons around the number), then a dropdown showing "month". Dropdown options: day, week, month, year.
- Because "month" is chosen, a two-option choice beneath it as two stacked radio rows:
  - "On day" (selected) with a compact day picker: a 7-column grid of the numbers 1 to 31 plus a final cell "Last", with 15 selected as a filled sage circle with dark ink text.
  - "On the" with two small dropdowns, "first" (first, second, third, fourth, last) and "Saturday".
- A cream-tint #F3EAD7 preview strip near the bottom with a small calendar icon: "Next: Thu, Jan 15 · Sun, Feb 15 · Sun, Mar 15".
- Bottom: a text button "Cancel" and a filled sage "Done" button with dark ink label.
- No explanation paragraphs, no info icons, no red.

**Phone, weekly (follow-up). Generate only this one screen.**
The same sheet with "Every 2 weeks" chosen. In place of the day grid, a row of seven round day toggles, S M T W T F S, with Mon and Thu selected. Preview: "Next: Mon, Dec 7 · Thu, Dec 10 · Mon, Dec 21". Don't change anything else.

**Phone, after I finish it (follow-up). Generate only this one screen.**
The same sheet for "Change the kitty litter" with "After I finish it" selected.
- One sentence-style row: the number stepper showing 3, a dropdown "days", and the words "after I finish it".
- A plain line beneath in secondary text: "Each time you finish, the next one is due 3 days later."
- A "First one due" label with three pill choices: "Today" (selected), "In 3 days", "Pick a date".
- Preview strip: "If you finish it today, the next one is due Wed, Dec 9."
- Don't change anything else.

**Desktop (1440 x 900). Generate only this one screen.**
The same picker as a 400 px popover anchored to the Repeat row in the task side panel (screen 2, desktop), with "On set dates", every 1 month, "On day 15" selected, and the preview strip. Same controls and copy as the phone sheet, laid out in one column.
