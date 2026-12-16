# Wishapp Design Guide

> "Don't search for it. Just wish for it."

## Brand identity

Wishapp is a hyperlocal social platform — Facebook + WhatsApp for people near you. The design is clean, white, modern and social. It feels like a native mobile app on phones and a spacious dashboard on desktop.

## Colour tokens

| Token | Light | Dark | Usage |
|-------|-------|------|-------|
| Primary | `#0B4DFF` | `#0B4DFF` | CTAs, links, active nav, chips |
| Lime | `#B8F25B` | `#B8F25B` | Add button (phone), online badges, success |
| Navy | `#1E2133` | `#F2F5FF` | Headings, body text |
| Background | `#FFFFFF` | `#12162A` | Page background |
| Card | `#FFFFFF` | `#1C2240` | Cards, sidebar, bars |
| Panel | `#F4F8FD` | `#151A33` | Desktop frame tint |
| Muted | `#F4F5F7` | `#252B4A` | Input fills, skeletons |
| Border | `#E5E7EB` | `#2A3058` | Dividers |
| Destructive | `#EF4444` | `#EF4444` | Errors, urgency |
| Accent | `#EBF0FF` | `#1A2255` | Active nav background |

All tokens are CSS variables in `src/index.css`. Change them once and the whole app updates.

## Typography

| Role | Family | Weight | Package |
|------|--------|--------|---------|
| Display / headings | **Poppins** | 700 | `@fontsource/poppins` |
| Body | **DM Sans** | 400–600 | `@fontsource-variable/dm-sans` |
| Wish codes | **JetBrains Mono** | 500 | `@fontsource/jetbrains-mono` |
| Telugu | **Noto Sans Telugu** | 400 | `@fontsource/noto-sans-telugu` |

No italics anywhere.

### Scale

| Name | Size | Font | Where |
|------|------|------|-------|
| Large title | 28px bold | Poppins | Page titles |
| Title 2 | 22px bold | Poppins | Section headings |
| Title 3 | 18px semi | DM Sans | Card titles |
| Body | 15px regular | DM Sans | Default text |
| Footnote | 13px | DM Sans | Timestamps, hints |
| Caption | 11px medium | DM Sans | Badges, tab labels |

## Layout grid

### Breakpoints

| Name | Range | Sidebar | Content |
|------|-------|---------|---------|
| **Phone** | < 768px | None (bottom bar) | Full width |
| **Tablet** | 768–1023px | 5rem icon rail | Full width |
| **Desktop** | 1024–1279px | 15rem labelled | Full width |
| **Wide** | 1280px+ | 18rem labelled | Full width |

### Desktop sidebar

```
┌─────────────────┐
│ ⚡ Wishapp       │  Logo + name
│                 │
│ [AR] Asha Reddy │  Compact profile row
│      @asha_r    │
│  3    0    –    │  Stats: Wishes / Fulfilled / Rating
│ ─────────────── │  Divider
│ 🏠 Wishes       │
│ 🧭 Discover     │  Navigation (48px items, rounded-2xl)
│ 💬 Chats        │  Active = blue bg + bold
│ 📋 My Activity  │
│ ⚙️ Settings     │
│                 │
│                 │
│ ↩ Logout        │
└─────────────────┘
```

White background. No card wrapping. Full height with `border-r`.

### Top bar

Phone: `[logo] [location] ——— [search] [bell] [avatar]`
Desktop: `—— [location chip] [search box ———] [bell] [chat] [+ Create a wish]`

### Bottom bar (phone only)

5 tabs. Active = pill indicator. Add Wish = lime pill when inactive.

## Page width rules

| Pages | Width |
|-------|-------|
| Feed, Discover, Chats, Activity | **Full** — uses all available space |
| Post detail, Profile, Add Wish, Person, Admin | **Constrained** — max 44rem, centred |

## Screen patterns

### Feed (Wishes)

- Neighbours row (stories-style circular avatars with online ring)
- "Feed" heading with Wishes/My Wishes tab switcher (right-aligned)
- Location + radius line with Filters button
- Masonry grid: 1 col (phone) → 2 cols (tablet) → 3 cols (wide)
- Pull-to-refresh on touch

### Discover

- Two tabs: "I can serve" / "Book nearby"
- Search bar + horizontally scrollable category chips
- Location + radius + count
- Desktop: list panel (28rem) left + map right, both fill the available height
- Phone: map fills screen, draggable bottom sheet (3 snap points) over it

### Chats

- Desktop: conversation list (24rem left panel) + chat (fills rest)
- Phone: list fills screen; tapping opens full-screen chat with back arrow
- Safety notice in every conversation
- Filter chips: ALL, Services, Jobs, Buy and sell, Match, Tasks

### My Activity

- 4 scrollable tabs: My Wishes, Proposals, Bookings, Donations
- Full-width cards with wish code, status badge, info grid
- Proposals + Manage buttons per card
- Donation summary banner (lime)

## Component catalogue

### WishCard

Hero image → chips → share/heart → title → description → 2×2 info grid → author row → proposal/seen counts → CTA button.

CTA varies by category:
- Service/Job/Task/Match/Buy → "Propose" / "Enquire"
- Donation → "Donate" (with funding progress bar)
- Event → "Book" / "Register"
- Sell/News → "Message"

### ActivityCard

Wish code badge + status → title → info grid → Proposals button + Manage.

### CompactWish (Discover list)

Thumbnail 64px + category + title + time + budget. Blue left border when selected.

### ProviderCard (Discover Book tab)

Avatar + name + verified + rating + online dot + services with prices + Book button.

### Stories row

Circular avatars (64px). Blue-to-lime gradient ring for online users. "Your story" with + badge. Horizontally scrollable.

### Filter chips

Pill buttons. Selected = primary fill + white text. Horizontally scrollable.

## Interaction rules

1. **Touch targets:** minimum 44px on all interactive elements
2. **No links in chat:** enforced client-side and server-side
3. **Pull-to-refresh:** phone only, with rotation arrow indicator
4. **Page transitions:** slide-in animations (`page-in`, `push-in`)
5. **Toasts:** sonner, bottom-centre (phone), bottom-right (desktop)
6. **Sheets:** slide up (phone), slide right (desktop)
7. **Keyboard:** visible focus ring on all focusable elements
8. **Reduced motion:** animations respect `prefers-reduced-motion`

## Dark mode

Controlled by `data-theme` attribute on `<html>`. Three options in Profile → Appearance: **Light**, **Dark**, **System**.

## Icons

Lucide React icons only. No emoji anywhere in the UI. Category illustrations are hand-drawn SVG components in `components/brand/CategoryArt.jsx`.

## Tech stack

| Layer | Technology |
|-------|-----------|
| Framework | React 19 |
| Build | Vite |
| Styling | Tailwind CSS v4 |
| Components | Hand-written (shadcn/ui pattern, Radix primitives) |
| Icons | Lucide React |
| Toasts | Sonner |
| Maps | Leaflet + offline sample tiles |
| Fonts | @fontsource packages (self-hosted, no Google Fonts CDN) |

## File structure

```
src/
├── index.css              # Tokens, animations, global styles
├── App.jsx                # Shell: sidebar, top bar, bottom bar, routing
├── auth.jsx               # Auth context, JWT, WebSocket
├── api.js                 # API client
├── meta.js                # Categories, formatters, link detection
├── hooks.js               # useMedia
├── saved.jsx              # Saved wishes context
├── pages/                 # One file per screen
├── components/
│   ├── ui/                # Button, Input, Dialog, Sheet, Switch, etc.
│   ├── social/            # PostCard, Stories, Search, FilterSheet, etc.
│   ├── brand/             # Logo, CategoryArt
│   └── map/               # Offline sample map
└── lib/
    └── utils.js           # cn() helper
```
