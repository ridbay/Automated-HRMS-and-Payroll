# ZenHR interface redesign

The old interface used 15 text sizes, 25 corner styles and 27 shadow styles, with small capitals and heavy weights on almost everything. When everything is emphasised, nothing stands out. The redesign sets one small scale for each property and adds a test that fails on anything outside it.

Screenshots use a fictional company, Ebony Crest Foods Ltd.

## Major changes

| Before | After | Why |
|---|---|---|
| Black-weight, letter-spaced capitals, often 8–11px | Sentence case, 12px minimum, three weights | Small capitals are slow to read, and heavy type everywhere hides the hierarchy |
| A coloured tile for every figure | One strip of figures per page | Figures can be compared in one glance |
| Several filled buttons competing | One main button in the page header; the rest are outlined | The next step is obvious |
| 15 colour families | Neutral, brand, green, amber, red | Colour now signals meaning; charts have their own small palette |
| Gradients, blurs, oversized corners | Flat surfaces with a border | Shadow now means only "this floats" |
| Product names such as "Managerial Hub" and "Payroll Control Center" | "Your team", "Payroll" | People should recognise a page by its name |
| Buttons that did nothing, and invented figures | Removed | A control should do what it promises, and an HR system must not show made-up data |

## Measured difference

Distinct values found in the source.

| Property | Before | After |
|---|---|---|
| Text sizes | 15 | 6 |
| Weights | 6 | 3 |
| Corner radii | 25 | 4 |
| Shadows in use | 27 | 2 |
| Icon sizes | 27 | 3 |
| Colour families | 15 | 5 |
| Padding classes | 85 | 39 |
| Gap classes | 25 | 13 |
| Margin classes | 55 | 28 |
| Arbitrary values | 47 | 0 |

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

### Typography

Inter. Weights: 400 body, 500 labels and buttons, 600 headings and figures.

| Class | Size / line height | Use |
|---|---|---|
| `text-xs` | 12 / 16 | Captions, badges, column headings |
| `text-sm` | 14 / 20 | Body, fields, buttons |
| `text-base` | 16 / 24 | Section headings |
| `text-xl` | 20 / 28 | Figures, dialog titles |
| `text-2xl` | 24 / 32 | Page titles |
| `text-3xl` | 32 / 40 | One leading figure, such as take-home pay |

### Icons

Lucide only, 1.75 stroke. 16px beside text, 20px alone, 24px in empty states. No coloured tile behind an icon. An icon-only button needs an accessible name.

### Shape and elevation

| Token | Value | Use |
|---|---|---|
| `rounded-sm` | 4px | Badges, tabs |
| `rounded-lg` | 8px | Buttons, fields |
| `rounded-xl` | 12px | Cards, dialogs |
| `rounded-full` | full | Avatars, dots |
| `shadow-sm` | raised | Active tab |
| `shadow-lg` | floating | Menus |
| `shadow-xl` | modal | Dialogs, drawers |

### Components and states

- **Buttons:** `.btn` with `-primary`, `-secondary`, `-ghost`, `-danger` or `-danger-quiet`. 40px high, or 32px with `-sm`. Every variant defines hover, pressed and disabled.
- **Fields:** `.field` and `.label`, with hover, focus and disabled states.
- **Focus:** one 2px brand outline for keyboard users.
- **Shared React parts** in `src/components/ui.tsx`: `PageHeader`, `StatStrip`, `StatusBadge`, `Avatar`, `Section`, `EmptyNote`.
- **Brand colour:** use `indigo-*` classes. They follow each company's chosen colour.
- **Motion:** animation is effectively off when the system asks for reduced motion.

## Before and after

### Public

#### Login

| Before | After |
|---|---|
| ![Login, before](before/01-login.jpg) | ![Login, after](after/01-login.jpg) |

#### Register

| Before | After |
|---|---|
| ![Register, before](before/02-register.jpg) | ![Register, after](after/02-register.jpg) |

#### Careers

| Before | After |
|---|---|
| ![Careers, before](before/03-careers.jpg) | ![Careers, after](after/03-careers.jpg) |

### HR

#### HR home

The invented "Q2 Team Townhall" event is gone. Key figures sit in one strip, followed by what needs a decision. "Payroll (Current)" is now "Annual salaries", which is what the number shows.

| Before | After |
|---|---|
| ![HR home, before](before/10-hr-dashboard.jpg) | ![HR home, after](after/10-hr-dashboard.jpg) |

#### Employees

Gallery, Roster and Org Map are now one table. A row opens the profile and a checkbox selects. The org chart lives only in the directory.

| Before | After |
|---|---|
| ![Employees, before](before/11-workforce.jpg) | ![Employees, after](after/11-workforce.jpg) |

#### Employee record

The gradient banner and profile-strength score are gone, so the person's details start near the top.

| Before | After |
|---|---|
| ![Employee record, before](before/12-employee-detail.jpg) | ![Employee record, after](after/12-employee-detail.jpg) |

#### Payroll

The module launcher repeated the tabs, so it was removed. Remittances now read as a list of names and dates.

| Before | After |
|---|---|
| ![Payroll, before](before/13-payroll.jpg) | ![Payroll, after](after/13-payroll.jpg) |

#### Attendance (HR)

| Before | After |
|---|---|
| ![Attendance (HR), before](before/14-attendance-admin.jpg) | ![Attendance (HR), after](after/14-attendance-admin.jpg) |

#### Leave requests (HR)

A table replaces cards. Requests that need a decision have a Review button; decided ones have a quieter Change.

| Before | After |
|---|---|
| ![Leave requests (HR), before](before/15-leave-approvals.jpg) | ![Leave requests (HR), after](after/15-leave-approvals.jpg) |

#### Onboarding and offboarding

| Before | After |
|---|---|
| ![Onboarding and offboarding, before](before/16-onboarding.jpg) | ![Onboarding and offboarding, after](after/16-onboarding.jpg) |

#### Directory and org chart

| Before | After |
|---|---|
| ![Directory and org chart, before](before/17-directory.jpg) | ![Directory and org chart, after](after/17-directory.jpg) |

#### Performance (HR)

| Before | After |
|---|---|
| ![Performance (HR), before](before/18-performance-admin.jpg) | ![Performance (HR), after](after/18-performance-admin.jpg) |

#### Surveys (HR)

| Before | After |
|---|---|
| ![Surveys (HR), before](before/19-surveys-admin.jpg) | ![Surveys (HR), after](after/19-surveys-admin.jpg) |

#### Learning (HR)

The invented completion rate, active-learner count and compliance percentages were removed, along with the two tabs built on them.

| Before | After |
|---|---|
| ![Learning (HR), before](before/20-lms-admin.jpg) | ![Learning (HR), after](after/20-lms-admin.jpg) |

#### Benefits (HR)

| Before | After |
|---|---|
| ![Benefits (HR), before](before/21-benefits-admin.jpg) | ![Benefits (HR), after](after/21-benefits-admin.jpg) |

#### Assets

| Before | After |
|---|---|
| ![Assets, before](before/22-assets.jpg) | ![Assets, after](after/22-assets.jpg) |

#### Knowledge base

| Before | After |
|---|---|
| ![Knowledge base, before](before/23-knowledge-base.jpg) | ![Knowledge base, after](after/23-knowledge-base.jpg) |

#### Reports

All charts share one palette, axis style and tooltip.

| Before | After |
|---|---|
| ![Reports, before](before/24-reports.jpg) | ![Reports, after](after/24-reports.jpg) |

#### Settings

The settings menu is light and grouped, and brand colours are plain swatches.

| Before | After |
|---|---|
| ![Settings, before](before/25-settings.jpg) | ![Settings, after](after/25-settings.jpg) |

#### Compliance

| Before | After |
|---|---|
| ![Compliance, before](before/26-compliance.jpg) | ![Compliance, after](after/26-compliance.jpg) |

#### Support

| Before | After |
|---|---|
| ![Support, before](before/27-support.jpg) | ![Support, after](after/27-support.jpg) |

### Employee

#### Employee home

Clocking in or out comes first, then four figures, then activity.

| Before | After |
|---|---|
| ![Employee home, before](before/30-portal.jpg) | ![Employee home, after](after/30-portal.jpg) |

#### Profile

The made-up manager, two-factor switch, password age and work schedule were removed.

| Before | After |
|---|---|
| ![Profile, before](before/31-profile.jpg) | ![Profile, after](after/31-profile.jpg) |

#### Attendance

One clock and one button. Totals moved to the side.

| Before | After |
|---|---|
| ![Attendance, before](before/32-attendance.jpg) | ![Attendance, after](after/32-attendance.jpg) |

#### Leave

Balances, your requests and who is away. "Who's away" now shows names.

| Before | After |
|---|---|
| ![Leave, before](before/33-leave.jpg) | ![Leave, after](after/33-leave.jpg) |

#### Pay

Renamed "Pay". Take-home pay is the largest item and opens the payslip.

| Before | After |
|---|---|
| ![Pay, before](before/34-my-payroll.jpg) | ![Pay, after](after/34-my-payroll.jpg) |

#### Benefits

| Before | After |
|---|---|
| ![Benefits, before](before/35-benefits.jpg) | ![Benefits, after](after/35-benefits.jpg) |

#### Performance

| Before | After |
|---|---|
| ![Performance, before](before/36-performance.jpg) | ![Performance, after](after/36-performance.jpg) |

#### Surveys

| Before | After |
|---|---|
| ![Surveys, before](before/37-surveys.jpg) | ![Surveys, after](after/37-surveys.jpg) |

#### Learning (employee)

| Before | After |
|---|---|
| ![Learning (employee), before](before/38-lms.jpg) | ![Learning (employee), after](after/38-lms.jpg) |

### Manager

#### Manager home

Renamed "Your team". The line under the title says what is waiting.

| Before | After |
|---|---|
| ![Manager home, before](before/40-manager-dashboard.jpg) | ![Manager home, after](after/40-manager-dashboard.jpg) |

#### Approvals

| Before | After |
|---|---|
| ![Approvals, before](before/41-manager-approvals.jpg) | ![Approvals, after](after/41-manager-approvals.jpg) |

#### Team reports

| Before | After |
|---|---|
| ![Team reports, before](before/42-team-reports.jpg) | ![Team reports, after](after/42-team-reports.jpg) |

### Recruiter

#### Recruiter home

| Before | After |
|---|---|
| ![Recruiter home, before](before/50-recruiter-dashboard.jpg) | ![Recruiter home, after](after/50-recruiter-dashboard.jpg) |

#### Recruitment

Renamed "Recruitment". The stage chart uses one colour because the stages are already labelled.

| Before | After |
|---|---|
| ![Recruitment, before](before/51-recruitment.jpg) | ![Recruitment, after](after/51-recruitment.jpg) |

#### Recruitment analytics

| Before | After |
|---|---|
| ![Recruitment analytics, before](before/52-recruitment-analytics.jpg) | ![Recruitment analytics, after](after/52-recruitment-analytics.jpg) |

#### Recruitment pipeline

Candidate cards keep name, role, skills, source and two actions.

| Before | After |
|---|---|
| ![Recruitment pipeline, before](before/53-pipeline.jpg) | ![Recruitment pipeline, after](after/53-pipeline.jpg) |

### Payroll officer

#### Payroll officer home

Setup tiles were removed. The current run and upcoming remittances lead.

| Before | After |
|---|---|
| ![Payroll officer home, before](before/60-payroll-dashboard.jpg) | ![Payroll officer home, after](after/60-payroll-dashboard.jpg) |

### Phone

#### Phone: employee home

| Before | After |
|---|---|
| ![Phone: employee home, before](before/70-mobile-portal.jpg) | ![Phone: employee home, after](after/70-mobile-portal.jpg) |

#### Phone: HR home

An odd number of figures no longer leaves an empty cell.

| Before | After |
|---|---|
| ![Phone: HR home, before](before/71-mobile-hr.jpg) | ![Phone: HR home, after](after/71-mobile-hr.jpg) |

#### Phone: employees

Name and status only. Edit and delete are on the profile or a wider screen.

| Before | After |
|---|---|
| ![Phone: employees, before](before/72-mobile-workforce.jpg) | ![Phone: employees, after](after/72-mobile-workforce.jpg) |
