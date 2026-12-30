# ZenHR interface redesign

The old interface used 15 text sizes, 25 corner styles and 27 shadow styles, with small capitals and heavy weights on almost everything. When everything is emphasised, nothing stands out. The redesign sets one small scale for each property and adds a test that fails on anything outside it.

## Major changes

| Before | After | Why |
|---|---|---|
| Black-weight, letter-spaced capitals, often 8–11px | Sentence case, 12px minimum, three weights | Small capitals are slow to read, and heavy type everywhere hides the hierarchy |
| A coloured tile for every figure | One strip of figures per page | Figures can be compared in one glance |
| Several filled buttons competing | One main button in the page header; the rest are outlined | The next step is obvious |
| 15 colour families | Neutral, brand, green, amber, red | Colour now signals meaning; charts have their own small palette |
| Gradients, blurs, oversized corners | White cards on a soft neutral canvas, with a short shadow ladder | Depth shows what is a surface, what is raised and what floats |
| Product names such as "Managerial Hub" and "Payroll Control Center" | "Your team", "Payroll" | People should recognise a page by its name |
| Buttons that did nothing, and invented figures | Removed | A control should do what it promises, and an HR system must not show made-up data |

## Specification

The source of truth is `tailwind.config.js` and `src/index.css`. `src/test/designTokens.test.ts` fails if an off-scale value returns.

### Spacing

| Class step | Size | Use |
|---|---|---|
| 1 | 4px | Label to value |
| 2 | 8px | Icon to text, buttons in a group |
| 3 | 12px | Table rows, field padding |
| 4 | 16px | Compact cells, form fields |
| 6 | 24px | Card padding, gaps between cards |
| 8 | 32px | Large breaks |
| 12 | 48px | Empty states |
| 16 | 64px | Public pages only (sign-in, registration, careers) |

### Typography

Inter for text. Geist (`font-display`) for page titles and figures; it has a drawn ₦, and figures use tabular numerals so amounts line up. Geist Mono for codes. Weights: 400 body, 500 labels and buttons, 600 headings and figures.

| Class | Size / line height | Use |
|---|---|---|
| `text-xs` | 12 / 16 | Captions, badges, column headings |
| `text-sm` | 14 / 20 | Body, fields, buttons |
| `text-base` | 16 / 24 | Section headings |
| `text-xl` | 20 / 28 | Dialog titles |
| `text-2xl` | 24 / 32 | Page titles, figures |
| `text-3xl` | 32 / 40 | One leading figure, such as take-home pay |
| `text-4xl` | 44px | Public pages only |

### Icons

Lucide only, 1.75 stroke. 16px beside text, 20px alone, 24px in empty states. No coloured tile behind an icon. An icon-only button needs an accessible name.

### Shape and elevation

| Token | Value | Use |
|---|---|---|
| `rounded-sm` | 6px | Tabs, small controls |
| `rounded-lg` | 8px | Buttons, fields |
| `rounded-xl` | 12px | Cards, dialogs |
| `rounded-full` | full | Avatars, dots, badges |
| `shadow-xs` | hairline | Buttons, fields |
| `shadow-sm` | resting | Cards, active tab |
| `shadow-md` | raised | Hovered cards, ink panels |
| `shadow-lg` | floating | Menus |
| `shadow-xl` | modal | Dialogs, drawers |

### Components and states

- **Buttons:** `.btn` with `-primary`, `-secondary`, `-ghost`, `-danger` or `-danger-quiet`. 40px high, or 32px with `-sm`. Every variant defines hover, pressed and disabled.
- **Fields:** `.field` and `.label`, with hover, focus and disabled states.
- **Focus:** one 2px brand outline for keyboard users.
- **Shared React parts** in `src/components/ui.tsx`: `PageHeader`, `StatStrip`, `StatusBadge`, `Avatar`, `Section`, `EmptyState`, `Steps`, `Meter`.
- **Charts:** `src/components/Chart.tsx` (tooltip, legend) and `src/utils/chart.ts` (palette, axes).
- **Loading:** `PageSkeleton` and `TableSkeleton` in `src/components/Skeleton.tsx`.
- **Ink:** `.ink` with `.on-ink` is the dark surface used by the sidebar, the clock and the pay summary. It is mixed from the company colour.
- **Engraving:** `Guilloche.tsx` draws the banknote-style line pattern. It is the only ornament: sign-in, careers, the pay summary and empty states.
- **Dialogs:** `useDialogKeys` closes the top dialog on Escape and keeps Tab inside it. A dialog needs a `.scrim` and a close button whose label starts with "Close".
- **Brand colour:** use `indigo-*` classes. They follow each company's chosen colour.
- **Motion:** 150–260ms, moving 8px at most. Do not use `AnimatePresence mode="wait"` for page sections: a section that changes right after mounting can stay blank. Movement is off when the system asks for reduced motion.

## Changes by screen

### HR

#### HR home

The invented "Q2 Team Townhall" event is gone. Key figures sit in one strip, followed by what needs a decision. "Payroll (Current)" is now "Annual salaries", which is what the number shows.

#### Employees

Gallery, Roster and Org Map are now one table. A row opens the profile and a checkbox selects. The org chart lives only in the directory.

#### Employee record

The gradient banner and profile-strength score are gone, so the person's details start near the top.

#### Payroll

The module launcher repeated the tabs, so it was removed. Remittances now read as a list of names and dates.

#### Leave requests (HR)

A table replaces cards. Requests that need a decision have a Review button; decided ones have a quieter Change.

#### Learning (HR)

The invented completion rate, active-learner count and compliance percentages were removed, along with the two tabs built on them.

#### Reports

All charts share one palette, axis style and tooltip.

#### Settings

The settings menu is light and grouped, and brand colours are plain swatches.

### Employee

#### Employee home

Clocking in or out comes first, then four figures, then activity.

#### Profile

The made-up manager, two-factor switch, password age and work schedule were removed.

#### Attendance

One clock and one button. Totals moved to the side.

#### Leave

Balances, your requests and who is away. "Who's away" now shows names.

#### Pay

Renamed "Pay". Take-home pay is the largest item and opens the payslip.

### Manager

#### Manager home

Renamed "Your team". The line under the title says what is waiting.

### Recruiter

#### Recruitment

Renamed "Recruitment". The stage chart uses one colour because the stages are already labelled.

#### Recruitment pipeline

Candidate cards keep name, role, skills, source and two actions.

### Payroll officer

#### Payroll officer home

Setup tiles were removed. The current run and upcoming remittances lead.

### Phone

#### Phone: HR home

An odd number of figures no longer leaves an empty cell.

#### Phone: employees

Name and status only. Edit and delete are on the profile or a wider screen.
