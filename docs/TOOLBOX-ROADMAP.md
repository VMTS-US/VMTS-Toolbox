# VMTS Toolbox: roadmap and decisions

Last updated: 2026-12-11. Status: the tools database, admin pages, favorites, recently used, request access, tool status and phone install are built on the `tools-admin` branch. The network check and the open questions below are still to do.

Related: [TOOLS-HTTPS-PLAN.md](TOOLS-HTTPS-PLAN.md), the IT project to put every internal tool behind https.

## Goal

One place where employees find and open every VMTS tool, on any device. Tools are only used on
the company network or VPN.

## Decisions so far

- **Tools move into the database** and get a simple admin page that leaves room to grow.
- **Admins see every tool** and all the admin controls. The role is stored so more roles can be
  added later, for example someone who can edit tools but not users.
- **No cross-department access for now.** People see the "Everyone" tools plus their own
  department's tools. Security groups and one-off grants are not planned.
- **Links and tools are separate.** The REEF, HR Portal, Employee Handbook and IT Helpdesk are
  *quick links*: for everyone, and they mostly work off the network. They will show as their own
  row. The two "Coming soon" placeholders (Product Lookup, Store Resources) will be removed.
- **Dashboard features to build:**
  1. Load the real tool list (below).
  2. Favorites: a star on each tile, with pinned tools at the top.
  3. Recently used: each person's last few tools. This also gives admins usage numbers.
  4. Request access: a button for people who can't see a tool they need.
  5. Tool status: Live, Coming soon or Retired.
- **Existing logins stay.** Tools that already have a login keep it. Long term, each tool uses
  Microsoft sign-in, or sits behind it through the front door (see the https plan). The Toolbox
  never stores or passes on passwords for other tools.
- **Hiding a link is not security.** The Toolbox decides who *sees* a link. Anyone on the network
  who knows a URL can still open it until that tool has its own login or Microsoft sign-in.

## Planned database design (draft)

- `tools`:
  - Identity: id (uuid), name, description, url, kind (`tool` | `link`), icon
  - Display: section, sort_order
  - Status: status (`live` | `coming_soon` | `retired`), network_only (bool)
  - Who can see it: audience (everyone, or a list of departments)
  - Future-proofing: owner, revision, created_at, updated_at
- `tool_favorites` (user, tool)
- `tool_visits` (user, tool, last_used_at), for "Recently used" and usage numbers
- `access_requests` (user, tool, message, status, handled_by, timestamps)
- Room to add later: groups, locations or stores, and per-person access.

## Current tool list (from Jake, 2026-12-08)

The section names are placeholder audiences until the real Microsoft 365 department names are
confirmed.

| Section | Tool | URL |
|---|---|---|
| All - VMTS | Store/Employee Directory | http://10.200.100.77:3000/Index.html |
| All - VMTS | Project Management Tool | http://10.200.100.77:5186/ |
| Accounting | Accounting Request | http://10.200.100.77:3000/accounting.html |
| Accounting | Accounting Maintenance | http://10.200.100.77:5187/ |
| Marketing | VMTS Survey Admin | https://vmts-survey.netlify.app/ |
| Marketing | VMTS Events | https://vmtsevents.netlify.app/ |
| Marketing | Google Analytics | http://10.200.100.77:3000/marketing/ |
| Property Management | Property Management | http://10.200.100.77:3000/property.html |
| Purchasing | PO Deletion | http://10.200.100.77:5184/ |
| Purchasing | Receiving Priority List | http://10.200.100.77:5185/ |
| IT - Pricing Team | Pricing Matrix | http://10.200.100.77:3000/Pricing-Matrix-All.html |
| IT - Pricing Team | ACE Pricing | http://10.200.100.77:3000/ace-pricing |
| IT | SAP Roles / TCode Lookup | http://10.200.100.77:3000/sap-lookup.html |
| IT | Employee Admin | http://10.200.100.77:3000/employee-admin.html |
| IT | Store Emergency Contacts | http://10.200.100.77:3000/emg-contacts.html |
| IT | Server Automations | http://10.200.100.77:3000/automations.html |
| IT | SOP Creation Tool | http://10.200.100.77:4321/ |
| IT | OMS+ Task Creation | http://10.200.100.77:5190/ |
| IT | Material Maintenance | http://10.200.100.77:5182/ |
| IT | Bin Locator | http://10.200.100.77:5183/ |
| IT | IT - Server Watcher | http://10.200.100.77:3002/ |
| IT | SAP File Downloader | http://10.200.100.77:5180/ |

Quick links (for everyone): The REEF, HR Portal, Employee Handbook, IT Helpdesk
(`http://10.200.100.77:3000/it-helpdesk.html`).

This is not the final list. More tools will be added and built over time.

## Network/VPN detection (idea)

Goal: gray out tools that won't open because the person isn't on the network or VPN, and show
everything else normally.

- **Recommended: check the visitor's public IP address.** Offices and stores reach the internet
  from known public IP addresses. This only detects VPN users if the VPN is **full tunnel**.
- A browser test against an internal address is unreliable for now. It needs https internally,
  and Chrome and Edge show a "local network access" pop-up.
- Hosting the Toolbox internally would make the check unnecessary, but quick links would then
  not work from outside the network or VPN.
- Gray tiles stay clickable, with a note: "Connect to VPN to use." A wrong guess must never lock
  anyone out.

## Open questions

- [x] Exact Microsoft 365 department names. Received 2026-12-11: 50 names, not standardized
      (e.g. "IT" and "IT USA", stores as "TEC <name>"). Solved with department groups, managed in
      /admin/departments; starter groups in supabase/setup/seed_department_groups.sql.
      Decisions: Blue Diamond is a store (missing its TEC prefix); IFILTER is its own group;
      General Overhead is the "Admin" group (the admin team, not Toolbox admins); ACE OVH is the
      "ACE" group. Property Management goes to the Admin group.
- [x] Is "IT - Pricing Team" a real department value? No. The two tools are now in a "Pricing"
      section: Pricing Matrix for Stores and IT, ACE Pricing for ACE and IT (2026-12-11).
- [ ] Should the sales area departments (East PHX 1, Dallas Area, Las Vegas 2...) see store tools?
      For now they're in the Sales group only.
- [ ] Store regions (Phoenix, Las Vegas, Dallas) as groups? Not set up yet.
- [ ] Where should access requests go: a list on the admin page, an email to admins, an IT
      Helpdesk ticket, or a combination?
- [ ] Is the VPN full or split tunnel? See the https plan for how to check.
- [ ] What are the public IP addresses of the offices and stores? Needed only for the IP check.
- [ ] Should the Toolbox stay on Netlify (reachable anywhere), or be internal-only?
      Current recommendation: Netlify.
- [ ] Is the old site at `10.200.100.77:3000/Index.html` being replaced by the Toolbox, or
      will both stay?

## Recommended order

Steps 1 and 2 are built; 3 and 4 are still to do.

1. Tools table, admin page, the real tool list, quick links row, and tool status.
2. Favorites, Recently used, and Request access.
3. The network check, once the VPN and IP answers are in.
4. Switch the URLs to the new https names when the IT project goes live.
