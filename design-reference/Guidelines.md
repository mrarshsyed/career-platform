# AI Career Intelligence Platform — Design System

A modern enterprise AI SaaS design system for a next-generation career intelligence and job success platform.

---

## Brand Identity

**Vision**: A futuristic, premium, intelligent, and trustworthy AI-powered talent operating system built to scale globally and remain timeless.

**Core Values**: Minimal, spacious, intelligent, accessible, enterprise-grade

**Style DNA**: Stripe + Linear + Notion + HubSpot + Vercel

---

## Color Palette

### Primary Colors

```css
/* Primary — Deep Indigo (Intelligence & Trust) */
--color-primary-50: #f0f4ff;
--color-primary-100: #e0e7ff;
--color-primary-200: #c7d2fe;
--color-primary-300: #a5b4fc;
--color-primary-400: #818cf8;
--color-primary-500: #6366f1;  /* Primary brand color */
--color-primary-600: #4f46e5;
--color-primary-700: #4338ca;
--color-primary-800: #3730a3;
--color-primary-900: #312e81;
--color-primary-950: #1e1b4b;
```

### Secondary Accent

```css
/* Secondary — Vibrant Purple (AI & Innovation) */
--color-secondary-50: #faf5ff;
--color-secondary-100: #f3e8ff;
--color-secondary-200: #e9d5ff;
--color-secondary-300: #d8b4fe;
--color-secondary-400: #c084fc;
--color-secondary-500: #a855f7;  /* Secondary accent */
--color-secondary-600: #9333ea;
--color-secondary-700: #7e22ce;
--color-secondary-800: #6b21a8;
--color-secondary-900: #581c87;
```

### AI Insight Highlight

```css
/* AI Highlight — Electric Cyan (AI Intelligence) */
--color-ai-50: #ecfeff;
--color-ai-100: #cffafe;
--color-ai-200: #a5f3fc;
--color-ai-300: #67e8f9;
--color-ai-400: #22d3ee;
--color-ai-500: #06b6d4;  /* AI insight color */
--color-ai-600: #0891b2;
--color-ai-700: #0e7490;
--color-ai-gradient: linear-gradient(135deg, #06b6d4 0%, #a855f7 100%);
```

### Neutral Grays

```css
/* Neutrals — Warm Grays (Professional & Readable) */
--color-neutral-0: #ffffff;
--color-neutral-50: #fafaf9;
--color-neutral-100: #f5f5f4;
--color-neutral-200: #e7e5e4;
--color-neutral-300: #d6d3d1;
--color-neutral-400: #a8a29e;
--color-neutral-500: #78716c;
--color-neutral-600: #57534e;
--color-neutral-700: #44403c;
--color-neutral-800: #292524;
--color-neutral-900: #1c1917;
--color-neutral-950: #0c0a09;
```

### Semantic Colors

```css
/* Success — Green */
--color-success-50: #f0fdf4;
--color-success-100: #dcfce7;
--color-success-500: #22c55e;
--color-success-600: #16a34a;
--color-success-700: #15803d;

/* Warning — Amber */
--color-warning-50: #fffbeb;
--color-warning-100: #fef3c7;
--color-warning-500: #f59e0b;
--color-warning-600: #d97706;
--color-warning-700: #b45309;

/* Error — Red */
--color-error-50: #fef2f2;
--color-error-100: #fee2e2;
--color-error-500: #ef4444;
--color-error-600: #dc2626;
--color-error-700: #b91c1c;

/* Info — Blue */
--color-info-50: #eff6ff;
--color-info-100: #dbeafe;
--color-info-500: #3b82f6;
--color-info-600: #2563eb;
```

### Background Colors

```css
/* Backgrounds */
--bg-base: #ffffff;
--bg-surface: #fafaf9;
--bg-elevated: #ffffff;
--bg-overlay: rgba(0, 0, 0, 0.4);
--bg-subtle: #f5f5f4;
```

---

## Typography System

### Font Families

```css
/* Primary — Inter (Clean, modern, excellent readability) */
--font-primary: 'Inter', -apple-system, BlinkMacSystemFont, 'Segoe UI', sans-serif;

/* Monospace — JetBrains Mono (Code, data, metrics) */
--font-mono: 'JetBrains Mono', 'SF Mono', Monaco, 'Cascadia Code', monospace;
```

### Font Import

```css
@import url('https://fonts.googleapis.com/css2?family=Inter:wght@300;400;500;600;700;800&display=swap');
@import url('https://fonts.googleapis.com/css2?family=JetBrains+Mono:wght@400;500;600&display=swap');
```

### Type Scale

```css
/* Display — Marketing & Hero */
--text-display-xl: 72px;     /* line-height: 90px, weight: 800 */
--text-display-lg: 60px;     /* line-height: 72px, weight: 800 */
--text-display-md: 48px;     /* line-height: 60px, weight: 700 */
--text-display-sm: 36px;     /* line-height: 44px, weight: 700 */

/* Headings — Dashboard & Content */
--text-h1: 32px;             /* line-height: 40px, weight: 700 */
--text-h2: 24px;             /* line-height: 32px, weight: 600 */
--text-h3: 20px;             /* line-height: 28px, weight: 600 */
--text-h4: 18px;             /* line-height: 28px, weight: 600 */
--text-h5: 16px;             /* line-height: 24px, weight: 600 */
--text-h6: 14px;             /* line-height: 20px, weight: 600 */

/* Body — Content & UI */
--text-body-xl: 20px;        /* line-height: 30px, weight: 400 */
--text-body-lg: 18px;        /* line-height: 28px, weight: 400 */
--text-body-md: 16px;        /* line-height: 24px, weight: 400 */
--text-body-sm: 14px;        /* line-height: 20px, weight: 400 */
--text-body-xs: 12px;        /* line-height: 18px, weight: 400 */

/* Labels — Form & UI Labels */
--text-label-lg: 14px;       /* line-height: 20px, weight: 500 */
--text-label-md: 12px;       /* line-height: 16px, weight: 500 */
--text-label-sm: 11px;       /* line-height: 16px, weight: 500 */

/* Code & Data */
--text-code-lg: 14px;        /* line-height: 20px, weight: 400, font: mono */
--text-code-md: 13px;        /* line-height: 18px, weight: 400, font: mono */
--text-code-sm: 12px;        /* line-height: 16px, weight: 400, font: mono */
```

### Usage Guidelines

**Display Text**: Hero sections, marketing pages, major page titles

**Headings**: Page titles (h1), section titles (h2), card titles (h3), subsections (h4-h6)

**Body Text**: Paragraphs, descriptions, content blocks

**Labels**: Form labels, input labels, metadata, helper text

**Code/Data**: Metrics, stats, code snippets, technical data

---

## Spacing System

Base unit: `4px` (0.25rem)

```css
--space-0: 0px;
--space-1: 4px;      /* 0.25rem */
--space-2: 8px;      /* 0.5rem */
--space-3: 12px;     /* 0.75rem */
--space-4: 16px;     /* 1rem */
--space-5: 20px;     /* 1.25rem */
--space-6: 24px;     /* 1.5rem */
--space-8: 32px;     /* 2rem */
--space-10: 40px;    /* 2.5rem */
--space-12: 48px;    /* 3rem */
--space-16: 64px;    /* 4rem */
--space-20: 80px;    /* 5rem */
--space-24: 96px;    /* 6rem */
--space-32: 128px;   /* 8rem */
```

### Spacing Usage

- **Component padding**: 12px-24px
- **Card padding**: 20px-32px
- **Section padding**: 48px-96px
- **Element gaps**: 8px-24px
- **Layout margins**: 24px-64px

---

## Border Radius System

```css
--radius-none: 0px;
--radius-sm: 6px;      /* Small elements, badges */
--radius-md: 8px;      /* Buttons, inputs, small cards */
--radius-lg: 12px;     /* Cards, panels */
--radius-xl: 16px;     /* Large cards, modals */
--radius-2xl: 20px;    /* Feature sections */
--radius-3xl: 24px;    /* Hero sections */
--radius-full: 9999px; /* Pills, avatars */
```

---

## Shadow System

```css
/* Subtle elevation */
--shadow-xs: 0 1px 2px 0 rgba(0, 0, 0, 0.05);
--shadow-sm: 0 1px 3px 0 rgba(0, 0, 0, 0.1), 0 1px 2px -1px rgba(0, 0, 0, 0.1);

/* Standard elevation */
--shadow-md: 0 4px 6px -1px rgba(0, 0, 0, 0.1), 0 2px 4px -2px rgba(0, 0, 0, 0.1);
--shadow-lg: 0 10px 15px -3px rgba(0, 0, 0, 0.1), 0 4px 6px -4px rgba(0, 0, 0, 0.1);

/* High elevation */
--shadow-xl: 0 20px 25px -5px rgba(0, 0, 0, 0.1), 0 8px 10px -6px rgba(0, 0, 0, 0.1);
--shadow-2xl: 0 25px 50px -12px rgba(0, 0, 0, 0.25);

/* Colored shadows for primary elements */
--shadow-primary: 0 8px 16px -4px rgba(99, 102, 241, 0.2);
--shadow-ai: 0 8px 16px -4px rgba(6, 182, 212, 0.2);
```

### Shadow Usage

- **xs/sm**: Subtle borders, input fields
- **md**: Cards, dropdowns
- **lg**: Elevated panels, popovers
- **xl/2xl**: Modals, drawers
- **primary/ai**: Hover states, AI elements

---

## Component Library

### Buttons

#### Primary Button
```
Background: --color-primary-600
Text: white
Padding: 10px 20px (md), 8px 16px (sm), 12px 24px (lg)
Border radius: --radius-md
Font: --text-body-sm, weight 500
Shadow: --shadow-sm
Hover: --color-primary-700, --shadow-md
Active: --color-primary-800
```

#### Secondary Button
```
Background: --color-neutral-100
Text: --color-neutral-900
Border: 1px solid --color-neutral-200
Padding: 10px 20px (md)
Border radius: --radius-md
Hover: --color-neutral-200, --shadow-sm
```

#### Ghost Button
```
Background: transparent
Text: --color-primary-600
Padding: 10px 20px (md)
Hover: --bg-subtle
```

#### AI Action Button
```
Background: --color-ai-gradient
Text: white
Padding: 10px 20px (md)
Border radius: --radius-md
Shadow: --shadow-ai
Icon: Sparkles or AI icon
```

---

### Inputs

#### Text Input
```
Background: white
Border: 1px solid --color-neutral-300
Border radius: --radius-md
Padding: 10px 14px
Font: --text-body-sm
Placeholder: --color-neutral-400
Focus: Border --color-primary-500, Shadow --shadow-primary
Height: 40px (md), 36px (sm), 44px (lg)
```

#### Select/Dropdown
```
Same as text input
Icon: Chevron down, --color-neutral-500
Dropdown panel: --bg-elevated, --shadow-lg, --radius-lg
```

#### Search Input
```
Same as text input
Icon: Search icon (left), 16px, --color-neutral-400
Padding left: 40px
```

---

### Cards

#### Standard Card
```
Background: white
Border: 1px solid --color-neutral-200
Border radius: --radius-lg
Padding: 24px
Shadow: --shadow-sm
Hover: --shadow-md (if interactive)
```

#### AI Insight Card
```
Background: linear-gradient(135deg, #f0f4ff 0%, #faf5ff 100%)
Border: 1px solid --color-primary-200
Border radius: --radius-lg
Padding: 20px
Icon: AI sparkle icon, --color-ai-500
Title: --text-h5, --color-neutral-900
Shadow: --shadow-sm
```

#### Dashboard Widget Card
```
Background: white
Border radius: --radius-xl
Padding: 24px
Shadow: --shadow-md
Header: Title (--text-h4) + subtitle (--text-body-sm, --color-neutral-500)
Content area: 20px top margin
```

---

### Navigation

#### Top Navigation Bar
```
Background: white / rgba(255, 255, 255, 0.8) backdrop-blur
Border bottom: 1px solid --color-neutral-200
Height: 64px
Padding: 0 24px
Logo: 32px height
Items: --text-body-sm, weight 500
Shadow: --shadow-sm (on scroll)
```

#### Sidebar Navigation
```
Background: --bg-surface
Width: 256px
Padding: 24px 16px
Border right: 1px solid --color-neutral-200

Nav item:
  Padding: 10px 12px
  Border radius: --radius-md
  Font: --text-body-sm, weight 500
  Icon: 20px, left aligned
  Hover: --bg-subtle
  Active: --color-primary-50, text --color-primary-700
```

---

### Tables

#### Enterprise Data Table
```
Background: white
Border: 1px solid --color-neutral-200
Border radius: --radius-lg
Overflow: hidden

Header row:
  Background: --color-neutral-50
  Font: --text-label-md, weight 600, uppercase
  Color: --color-neutral-600
  Padding: 12px 16px
  Border bottom: 1px solid --color-neutral-200

Body row:
  Padding: 16px
  Border bottom: 1px solid --color-neutral-100
  Hover: --bg-subtle
  Font: --text-body-sm

Cell alignment: Left (default), right (numbers), center (actions)
```

---

### Modals

```
Overlay: --bg-overlay, backdrop-blur-sm
Container: --bg-elevated, --radius-xl, --shadow-2xl
Max width: 600px (md), 800px (lg), 400px (sm)
Padding: 32px
Header: --text-h3, margin-bottom 24px
Footer: Padding-top 24px, border-top 1px solid --color-neutral-200
```

---

### Badges & Status

#### Status Badge
```
Padding: 4px 10px
Border radius: --radius-full
Font: --text-label-sm, weight 500
Background variants:
  - Success: --color-success-50, text --color-success-700
  - Warning: --color-warning-50, text --color-warning-700
  - Error: --color-error-50, text --color-error-700
  - Info: --color-info-50, text --color-info-700
  - Neutral: --color-neutral-100, text --color-neutral-700
```

#### Dot Indicator
```
Size: 8px circle
Margin right: 8px
Colors: Match status badge colors
```

---

### Progress Bars

```
Background: --color-neutral-200
Height: 8px (md), 4px (sm), 12px (lg)
Border radius: --radius-full
Fill: --color-primary-500 or --color-ai-gradient
Shadow (fill): --shadow-sm
```

---

### Toggle Switches

```
Width: 44px
Height: 24px
Border radius: --radius-full
Background (off): --color-neutral-300
Background (on): --color-primary-500
Knob: 20px circle, white, --shadow-md
Transition: 200ms ease
```

---

### Tabs

```
Container: Border-bottom 1px solid --color-neutral-200
Tab item:
  Padding: 12px 16px
  Font: --text-body-sm, weight 500
  Color: --color-neutral-600
  Border-bottom: 2px solid transparent
  Hover: --color-neutral-900
  Active: --color-primary-600, border-bottom --color-primary-600
Gap: 8px
```

---

## Iconography

**Library**: Lucide React (lucide-react)

**Sizes**:
- Small: 16px (inline text, labels)
- Medium: 20px (buttons, nav items)
- Large: 24px (headers, features)
- XL: 32px+ (heroes, illustrations)

**Colors**: Match text color or use theme colors

**Stroke width**: 2px (default)

**AI Icons**: Sparkles, Brain, Zap, TrendingUp, Target, Award

---

## Charts & Data Visualization

**Library**: Recharts

**Colors**:
- Primary series: --color-primary-500
- Secondary series: --color-secondary-500
- AI insights: --color-ai-500
- Multi-series: Use color scale from primary palette

**Style**:
- Grid: Dotted, --color-neutral-200
- Axis labels: --text-body-xs, --color-neutral-500
- Tooltips: --bg-elevated, --shadow-lg, --radius-md
- Area charts: Gradient fill with 40% opacity

---

## Layout Patterns

### Dashboard Grid
```
Container: max-width 1440px, margin 0 auto, padding 24px
Grid: CSS Grid, gap 24px
Columns: 12-column grid
Responsive: 1 col (mobile), 2 col (tablet), 3-4 col (desktop)
```

### Content Max Width
```
Text content: 768px
Form content: 600px
Dashboard: 1440px
Full width: 100%
```

---

## Responsive Breakpoints

```css
--breakpoint-sm: 640px;   /* Mobile landscape */
--breakpoint-md: 768px;   /* Tablet */
--breakpoint-lg: 1024px;  /* Desktop */
--breakpoint-xl: 1280px;  /* Large desktop */
--breakpoint-2xl: 1536px; /* Wide screen */
```

---

## Animation & Transitions

```css
/* Standard transitions */
--transition-fast: 150ms ease;
--transition-base: 200ms ease;
--transition-slow: 300ms ease;

/* Easing curves */
--ease-in: cubic-bezier(0.4, 0, 1, 1);
--ease-out: cubic-bezier(0, 0, 0.2, 1);
--ease-in-out: cubic-bezier(0.4, 0, 0.2, 1);
```

**Use cases**:
- Hover states: --transition-fast
- Dropdowns/modals: --transition-base
- Page transitions: --transition-slow

---

## Accessibility

### Contrast Ratios
- Body text: Minimum 4.5:1
- Large text (18px+): Minimum 3:1
- UI components: Minimum 3:1

### Focus States
```
Outline: 2px solid --color-primary-500
Outline offset: 2px
Border radius: Match element
```

### Screen Reader
- Use semantic HTML
- ARIA labels for icons
- Alt text for images
- Skip links for navigation

---

## Implementation Notes

### Tailwind CSS v4 Integration

All design tokens can be used as Tailwind classes:

```tsx
// Colors
className="bg-primary-600 text-white"
className="border-neutral-200"

// Spacing
className="p-6 gap-4"

// Typography
className="text-h3 font-semibold"

// Shadows
className="shadow-md hover:shadow-lg"

// Radius
className="rounded-lg"
```

### CSS Custom Properties

Import tokens in your theme.css:

```css
@import url('./design-tokens.css');
```

Then use directly:

```css
.card {
  background: var(--bg-elevated);
  padding: var(--space-6);
  border-radius: var(--radius-lg);
  box-shadow: var(--shadow-md);
}
```

---

## Brand Examples

### AI Insight Component Pattern
```tsx
<div className="bg-gradient-to-br from-primary-50 to-secondary-50 border border-primary-200 rounded-lg p-5">
  <div className="flex items-start gap-3">
    <Sparkles className="w-5 h-5 text-ai-500" />
    <div>
      <h4 className="text-h5 text-neutral-900 mb-1">AI Insight</h4>
      <p className="text-body-sm text-neutral-600">Your skills match 87% of senior roles in Product Design.</p>
    </div>
  </div>
</div>
```

### Dashboard Card Pattern
```tsx
<div className="bg-white rounded-xl shadow-md p-6">
  <div className="flex items-center justify-between mb-5">
    <div>
      <h3 className="text-h4 text-neutral-900">Career Trajectory</h3>
      <p className="text-body-sm text-neutral-500 mt-1">Your skill growth over time</p>
    </div>
    <button className="text-body-sm text-primary-600 hover:text-primary-700">View All</button>
  </div>
  {/* Chart content */}
</div>
```

### Primary CTA Pattern
```tsx
<button className="bg-primary-600 hover:bg-primary-700 text-white px-5 py-2.5 rounded-md font-medium text-body-sm shadow-sm hover:shadow-md transition-all">
  Get Started
</button>
```

---

## Design Principles

1. **Clarity First**: Every element should have a clear purpose
2. **Generous Spacing**: Never feel cramped—breathing room builds premium feel
3. **Subtle Gradients**: Use soft gradients to add depth without distraction
4. **Consistent Elevation**: Use shadows consistently to establish visual hierarchy
5. **Data Readability**: Tables and charts should be scannable at a glance
6. **AI Distinction**: AI-powered features should have visual distinction (gradients, special colors)
7. **Enterprise Polish**: Professional, trustworthy, never playful
8. **Accessible Always**: Meet WCAG 2.1 AA standards minimum

---

**Version**: 1.0.0  
**Last Updated**: May 2026  
**Platform**: AI Career Intelligence SaaS
