# admin

Internal admin app. Next.js 15 (App Router, Turbopack), Catalan-only, port 3005. Same-origin rewrites send `/api/auth/*` and `/api/v1/*` to `apps/api`
(`next.config.ts`); the browser never sees the API origin. Read the root
`AGENTS.md` and `docs/auth.md` first; this file only covers what is specific to
this app.

## Every page goes through `<PageShell>` — no exceptions

A page component's top-level element is always `<PageShell>`. It is the single
place the breadcrumb data, the visible page header, and the document title are
declared, so those never drift between pages. A new route that renders its own
ad-hoc header, or omits the breadcrumb, is a bug — reviewers should reject it.

```tsx
// app/(app)/members/[id]/page.tsx
export default async function MemberDetailPage({ params }: PageProps) {
  const member = await fetchMember(params.id);
  return (
    <PageShell
      breadcrumb={[
        { label: "membres", href: "/members" },
        { label: member.fullName }, // dynamic leaf, no href = current page
      ]}
      title={member.fullName}
      description="perfil, historial d'altes i baixes, i accions."
    >
      {/* page body */}
    </PageShell>
  );
}
```

Rules the shell enforces, and that you must respect when adding a page:

- **Breadcrumb is required and declared as data.** An array of
  `{ label: string; href?: string }`, root-first, _without_ the `dashboard` root —
  the shell prepends it. The last entry has no `href` and renders as the
  current page. `label` is lowercase Catalan for fixed segments; a dynamic leaf
  (a person's name, a campaign label) is shown as it comes from the data.
  The dashboard passes no `breadcrumb` at all: its whole trail is the root.
- **Dynamic segments** come from the loaded record, so the crumb lives in the
  page (a server component that has already fetched the record), never in a
  path-derived client component. `dashboard › sol·licituds › Berta Puig` is a
  two-entry `breadcrumb` prop:
  `[{label:"sol·licituds",href:"/registrations"}, {label:"Berta Puig"}]`.
- **Document title changes per page.** `<PageShell>` sets `document.title` from
  a `dashboard · <trail>` template on the client, and every page _also_ exports
  Next `metadata` (static routes) or `generateMetadata` (dynamic routes) so the
  server response and the tab are right before hydration. Build both from
  `src/lib/page-title.ts` and they cannot drift:
  `export const metadata = adminMetadata(BREADCRUMB, TITLE, DESCRIPTION)`.
  `adminMetadata` derives the trail with the same `pageTrail()` the shell uses
  and emits an **absolute** title, because `adminTitle` already applies the
  `dashboard ·` prefix that the root layout's `dashboard · %s` template would
  otherwise apply a second time.
- **The header is the shell's, not yours.** Title, description, and an optional
  `actions` slot (right-aligned on `sm+`, stacked under the title on a phone)
  are props. A client component deeper in the page that owns a page-wide
  action, such as a table's CSV export, adds it to the same row with
  `<PageAction>`; those come first and the `actions` prop ends the row. Do not
  add a second `<h1>` or a bespoke toolbar above the content.

The full prop shape (`src/components/shell/page-shell.tsx`):

```ts
interface PageShellProps {
  breadcrumb?: readonly BreadcrumbEntry[]; // default [], no `dashboard` root
  title: string;
  description?: string;
  actions?: React.ReactNode;
  children?: React.ReactNode;
}
```

**The breadcrumb is responsive.** Below `md` it renders at the top of the
content column. At `md+`, `ResponsiveBreadcrumbs` portals the same page-owned
trail into the app header beside the sidebar toggle. This keeps a long dynamic
record name out of the cramped mobile header without duplicating breadcrumb
data or asking the parent layout to fetch the record again.

`<PageShell>` also owns the content column, exported as `PAGE_CONTAINER_CLASS`
so `(app)/loading.tsx` can use the same one — the skeleton and the page it
becomes must not shift. The `(app)` layout deliberately contributes no padding
or max-width of its own.

The catalogue of fixed routes and their Catalan labels lives in `src/lib/nav.ts`
— the sidebar reads it, and pages should take their fixed crumb labels from the
same wording so a route is never labelled two different ways. The breadcrumb
itself no longer reads it: crumbs are page-declared, because only the page has
the record a dynamic leaf names.

`navGroups` has three groups. **principal** holds the `dashboard` (`/`,
`exact`), which is also the breadcrumb/title root, and `analítiques`
(`/analytics`, who contacts which companies); every member sees both.
**inscripcions** holds
`sol·licituds` (carries the pending badge) and `invitacions`; the shell hides
this whole group when no campaign is open for registration. **organització**
holds `membres` and `campanyes`. Anything that leaves the app is not a nav group
— see "External links" below.

## Mobile first — the layout is designed for a phone and scaled up

This app is used on a phone as often as on a laptop (committee members checking
the review queue between classes). Build every screen mobile-first:

- Start from the single-column, ~360px layout. Add `sm:` / `md:` / `lg:`
  refinements on top; never design desktop-first and cram it down.
- **A table stays a table at every width.** Do not turn rows into stacked
  cards on a phone — a list of records reads as a table, and two different
  shapes for one screen is two layouts to keep in agreement. Narrow viewports
  get a horizontally scrollable table inside its own `overflow-x-auto`
  wrapper (never the page body), and columns that are not worth the sideways
  scroll are hidden with responsive classes. See "Tables" below.
- Touch targets ≥ 44px. Primary actions reachable with a thumb — prefer a
  bottom-anchored action bar or a `Sheet` over a top-right button row on small
  screens.
- Test at 360×640 before calling a page done.

### Navigation on mobile

The sidebar collapses to a `Sheet` (hamburger in the header) on `< md`. That
is built into `@repo/ui/sidebar` — the same `<AppSidebar>` renders itself as a
`Sheet` below the provider's 768px `isMobile` breakpoint, so there is no second
mobile nav to maintain. The hamburger is `<SidebarToggle>`, which replaces the
shared `<SidebarTrigger>` for two reasons: the trigger is a fixed 28px (under
the touch-target floor) and the control means different things at the two sizes
(open a drawer vs. collapse a rail), so it shows a different icon for each. A
bottom tab bar was considered and rejected for now: on iOS Safari a
`position: fixed` bottom bar fights the dynamic address/toolbar chrome (it
jumps when the toolbar shows/hides, and taps near it re-summon the toolbar
instead of hitting the target). If we ship the bottom bar later it must be
gated to the installed PWA (`display-mode: standalone`), where that chrome is
gone, and fall back to the `Sheet` in a browser tab. Until then: header +
`Sheet`.

Tapping a nav row closes the sheet (`setOpenMobile(false)` in `SidebarNav`).
Client navigation swaps the page underneath without unmounting the sidebar, so
without this the drawer sits open on top of the page you just asked for. The
call is a no-op on `md+`, where the sidebar is a persistent rail. Any new row
added to the mobile nav needs the same handler.

## Tables

**Every list screen renders through one component: `<DataTable>`**
(`src/components/data-table/`). Members, sol·licituds, invitacions and campanyes
all use it, and a new list must too. It owns the header row, the row density,
the loading skeleton, the empty state, the error state, the pager and the CSV
export control, so a list cannot look like a different product from the one
next to it. A page that draws its own `<table>`, or its own "no hi ha res"
panel, is a bug — reviewers should reject it.

**All querying is server-side.** Search, filters, ordering and pagination are
URL search parameters (`?q=&status=&filter=&sort=&dir=&page=`), read with
`useTableParams` (`src/lib/table-params.ts`) and passed straight to the API.
What renders is exactly the set the API returned, in the order it returned it,
for the parameters currently in the address bar.

- **Never filter, search, sort or paginate rows already in memory.** A
  `.filter()` over `query.data` to implement a control is the specific bug
  this section exists to prevent. If the API cannot back a filter yet, leave
  the control out and say so — do not fake it on the client.
- **Sort is `?sort=&dir=`**, two independent enums validated by
  `listQuerySchema` in `@repo/constants/validators/admin-list` and resolved in
  SQL by the repository. One definition, so a screen that misspells a key
  fails `check-types` instead of collecting a 422. A stale or hand-typed
  `?sort=` falls back to the list's default rather than travelling to the API.
- **A column is sortable by declaring `sortKey`**, never by a client-side
  comparator — that is the same rule as above, said where it is tempting to
  break it. No `sortKey`, no control: `<DataTable>` draws a header button only
  for a column that declared one on a table that passed `sort`.
- **Every column sorts by its own value.** `nom` and `cognoms` are separate
  keys, not one "order by name" that secretly means surname-first: someone
  looking for a person they know by given name clicks `nom`, someone reading a
  roll clicks `cognoms`. A column with no single value to order by (campaigns'
  `flags`, two independent badges) declares no key at all.
- **The selection scope is the search plus the filters, never the sort or the
  page.** Sorting reorders the same set and paging shows another slice of it,
  so the ticks still mean the same people and must survive; changing a filter
  means a different set, so the selection is dropped. `useTableParams` returns
  the `scope` string, built from `defaults` alone — which is why the reserved
  keys cannot be in it.
- **`page`, `sort` and `dir` are reserved URL keys** owned by
  `useTableParams`; putting one in `defaults` is a compile error. Every setter
  resets the page unless the caller names one, so that rule lives in the hook
  rather than in fourteen call sites that each have to remember it.
- **Every bulk action confirms, then reports through `reportBulkOutcome`**
  (`src/lib/bulk-outcome.ts`). Every non-zero count is named and a partial
  failure is a warning toast, never a green one: the description carries names
  somebody has to chase by hand.
- Search boxes are debounced (`<TableSearch>`) and then pushed to the URL; the
  URL change is what triggers the request. Typing does not filter anything.
- Changing a filter or the search resets `page` to 1. An offset from the old
  result set is meaningless against a new one.
- `router.replace`, not `push`: paging should not build a history stack that
  the back button has to walk out of.
- Every list table is searched and paginated by its server route with `q`,
  `limit` and `offset`; endpoint-specific filters go to that route too. Follow
  `src/components/members/members-table.tsx` as the reference implementation.

**Columns are declared once** as `DataTableColumn<Row, SortKey>[]`, usually at
module scope. `primary: true` marks the cell that identifies the record and
carries the emphasis — it does not draw the link itself. Responsive display
classes go in `className`, which is applied to the `<th>` and every `<td>`
together so a header can never drift away from its column — this is also how a
column not worth a sideways scroll is dropped below `md`. `sortKey` is the wire
value from the list's key union in `@repo/constants`, and `sortFirst` the
direction the first click asks for — `desc` on a date column, because someone
clicking one means "newest first"; a column with a `sortKey` renders through
`<SortHeader>` on a table that passed `sort`, and as a plain `<th>` otherwise.

**Navigation is the whole row, not a cell.** A table that passes `rowHref` gets
one overlay `<Link>` stretched across the row, named by `rowLabel`, with the
selection checkbox and `rowActions` cells raised above it — a row of six links
is six tab stops to one place. A per-cell anchor in a `primary` column would
nest inside that overlay, so there must not be one. The header buttons sit
ahead of the row links in the tab order, which is why sorting stays reachable.

**Every list exports to CSV through one mechanism.** `<DataTable>` takes a
`csvExport` and every list gives it one, from its lib's export hook
(`useMembersExport`, `useRegistrationsExport`, `useInvitationsExport`,
`useCampaignsExport`), each a thin call to `useTableExport`
(`src/lib/table-export.ts`). The hook fetches the file through the generated
client, saves it under the name the API's `Content-Disposition` gives it, and
toasts a failure like any other mutation.

- **The control sits in the page header, beside the title.** It acts on the
  whole filtered list rather than on a row or a page of it, so it is a page
  action. `<DataTable>` portals it with `<PageAction>`
  (`src/components/shell/page-actions.tsx`) into the slot at the start of
  `<PageShell>`'s action row. It comes before the page's own `actions` as the
  secondary, outline button, and stacks under the title with them on a phone.
  Pages never place it, and the toolbar above the table holds only the search
  and the filters.

- **The export is the list's query without the page, resolved on the server.**
  Each lib builds its API parameters in one function (`membersApiQuery` and
  its siblings); the list hook adds `limit`/`offset` to that and the export
  hook sends it as it is, to `GET /v1/admin/<list>/export`. The route runs the
  list's own repository query and answers with every matching row, so the file
  holds exactly what the table is searched, filtered and ordered to — all of
  it, not the page on screen.
- **Never build a CSV from rows already in memory.** It would hold one page,
  and it is the same bug as filtering or sorting them on the client.
- More rows than `LIST_EXPORT_MAX_ROWS` is a 409, and the toast for it asks for
  narrower filters rather than the generic "the state changed" copy.
- **A new list adds an export route next to its list route** in `apps/api`
  (then `npm run generate:api`), adds that path to `EXPORT_REQUESTS` in
  `src/lib/table-export.ts` — `check-types` fails until it does — and wires it
  the same way: one function building the list's API parameters, shared by the
  list hook and an export hook, whose result goes to `<DataTable csvExport>`.

**The analytics tables are outside this contract.** Everything under
`/analytics`, and the contacts block on a member's fitxa, renders a
fixed five-minute Odoo snapshot with no query of its own: there is no route to
sort, so "server-side sort" there would mean sorting an in-memory array inside
the API. Paging is the one exception: `<PagedContacts>` slices on the client,
because the page already holds every row. Anything that needs ordering or
search has to turn the snapshot into a queryable list first.

## Analytics

`/analytics` ("jo") is everyone's first tab: the viewer's own month, streak and
milestones, from `GET /v1/admin/profile/outreach`. It shows nobody else's
figures, and there is no ranking. The other tabs, `/analytics/summary`,
`/analytics/members`, `/analytics/contacted` and `/analytics/waiting`, need
`analytics.read` and share one read, `GET /v1/admin/analytics/outreach`.

`<AnalyticsFrame>` owns the tabs and the screens for Odoo being down or there
being nothing to count. `<AnalyticsPage>` is that frame plus the capability
check and the shared read. A new page is an entry in `ANALYTICS_PAGES` plus a
route that passes its key.

The periods and deadlines on the summary are constants in
`src/lib/outreach-calendar.ts`. IAESTE España sets the exact deadlines each
year, so the page only ever says "mitjan".

What counts as a contact is decided in one place,
`apps/api/src/lib/outreach.ts`.

## PWA

`apps/admin` is installable and receives web-push notifications.

- `public/manifest.webmanifest` plus `icon-192.png`, `icon-512.png`,
  `icon-maskable-512.png`, `apple-touch-icon.png` and `icon.svg` — a navy `IA`
  monogram. `display: "standalone"`, `start_url` and `scope` `/`. The root
  layout wires them through Next's `metadata.manifest` / `metadata.icons` and a
  per-scheme `viewport.themeColor` matched to `--background`.
- One service worker at `public/sw.js`. Plain JS served as a static file, never
  compiled or bundled, so what you read is what the browser runs. It handles
  `push` (show a notification from the JSON payload `{ title, body, url, tag }`)
  and `notificationclick` (focus an open admin tab and navigate it, else
  `openWindow`). It does **no** offline caching: every screen here is live,
  session-gated data and a stale cached shell would be worse than an error.
  `<ServiceWorker>` (mounted in the `(app)` layout) registers it after `load`.
- Push lives in `src/lib/push.ts`, through the generated client, never raw
  `fetch`: `GET /v1/admin/push/public-key` →
  `PushManager.subscribe({ applicationServerKey })` →
  `POST /v1/admin/push/subscribe`. Unsubscribing calls
  `subscription.unsubscribe()` first, then `POST /v1/admin/push/unsubscribe` —
  that order leaves at worst a stale row the API prunes on its next 410, rather
  than a live subscription the user believes they turned off.
- Never hardcode the VAPID key — fetch it. An empty string means push is
  disabled server-side, so `<NotificationsToggle>` renders nothing at all,
  as it does on a browser without `serviceWorker`/`PushManager`/`Notification`.
  A dead control is worse than no control.
- Ask for notification permission from a deliberate user action — the header
  toggle — never on load. A prompt nobody asked for is how a site earns a
  permanent block.

## External links

The sidebar's bottom section, `enllaços externs`, holds three links that leave
the admin app: `web` (the marketing site), `blog` (the Payload CMS admin at
`apps/cms`) and `odoo`. They are modelled in `src/lib/nav.ts` as
`externalNavItems`, kept out of `navGroups` on purpose: they are not routes of
this app, so they must never match `isActive`, resolve a breadcrumb, or be
prefetched by `<Link>` (each renders as a plain
`<a target="_blank" rel="noopener noreferrer">`). `SidebarNav` renders them once,
in their own `SidebarGroup` pinned to the bottom of `SidebarContent`, never
interleaved with a nav group.

The hrefs are resolved in the `(app)` layout and passed down as `externalHrefs`,
because `WEB_PUBLIC_ORIGIN` and `CMS_PUBLIC_ORIGIN` are server-only config: the
client sidebar never imports `@repo/env`. `web` is `env.WEB_PUBLIC_ORIGIN`,
`blog` is `${env.CMS_PUBLIC_ORIGIN}/admin`, and `odoo` is the fixed
`ODOO_URL` constant in `nav.ts` (no env var). In production both origin vars are
required — a missing value fails the env parse at boot rather than shipping a
`localhost` link (`packages/env/src/parse.ts`, `urlRequiredInProduction`).

## Data fetching

- Server components with `getServerApiClient()` (`src/lib/api.server.ts`) for
  the first paint of a page — it forwards the session cookie.
- TanStack Query (`src/lib/api.ts`, the browser client) for anything that
  mutates or polls: the review queue, the members table, every action button.
- Errors surface as rendered state (`ErrorState`), never a swallowed
  `console.error` — same rule as the rest of the repo.

## Before you finish

From the repo root: `npm run lint && npm run check-types && npm run test`.
All three gate CI. `eslint . --max-warnings 0` here means a `max-lines` warning
(300) fails the build — split components the way `@repo/ui` splits `sidebar`.
