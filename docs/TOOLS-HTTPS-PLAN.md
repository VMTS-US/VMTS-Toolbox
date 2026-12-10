# Plan: internal tools on https behind one front door

Last updated: 2026-12-09. Status: proposal. Nothing has been set up yet. Goal: keep it **$0**.

Related: [TOOLBOX-ROADMAP.md](TOOLBOX-ROADMAP.md)

## What it is

Today, tools are opened by IP address and port, over plain http, e.g. `http://10.200.100.77:5184/`.
After this project, each tool has a real name over https, e.g. `https://po-deletion.tools.vmts.com`,
and one front door program (a reverse proxy) on the server sends each request to the right tool.

```
Today:   browser ──http──▶ 10.200.100.77:5184   (one door per tool, unencrypted)

After:   browser ──https──▶ front door on :443 ──▶ localhost:5184  PO Deletion
                                              ├──▶ localhost:5185  Receiving Priority
                                              └──▶ localhost:3000  pages on the old :3000 site
```

The tools themselves mostly don't change. They keep running where they are.

## The four pieces

1. **Names (DNS).** Add internal-only records `*.tools.<company domain>` that point to
   `10.200.100.77`.
   - Use a domain the company already owns. Certificates can't be issued for made-up names like
     `vmts.local`, and `.local` conflicts with how phones and Macs find devices on the network.
   - Create an internal zone for `tools.<domain>` only. An internal zone for the whole domain
     would hide the company's public records from people inside the network.
2. **Certificate (the padlock).** Use Let's Encrypt with a wildcard certificate (`*.tools.<domain>`),
   proven through DNS. This is free, renews itself, works on every phone and computer, and the
   server never has to be open to the internet. The wildcard also keeps individual tool names out
   of public certificate logs.
   - **Why not a paid certificate:** maximum certificate lifetimes are 200 days now, dropping to
     100 days in March 2027 and 47 days by 2029, so renewal has to be automated anyway.
   - **Why not the company's own certificate authority (AD):** phones and personal devices would
     need a profile installed before they trust it.
3. **The front door (reverse proxy): Caddy.** Give each tool its own subdomain, not a path like
   `/po-deletion`. Many small web apps (Vite apps especially) break when they're served under a
   path, and subdomains keep each tool's logins and saved data apart.
4. **Lock the side doors.** Use the firewall to close the direct ports (5180–5190, 3000, 3002,
   4321 and so on) so the only way in is https on port 443.

Example Caddy setup (draft):

```
po-deletion.tools.vmts.com   →  localhost:5184
receiving.tools.vmts.com     →  localhost:5185
pricing.tools.vmts.com       →  localhost:3000
```

## The bonus: Microsoft sign-in in front of every tool

Once the front door exists, **oauth2-proxy** can require Microsoft sign-in before any tool opens,
without changing the tools:
- People must be signed in with a VMTS Microsoft account, and access can be limited to certain
  people.
- People already signed in to the Toolbox go straight through.
- There's a log of who opened what.

Tools that already have their own login keep it as a second layer.

## Free tools and services

| What | Tool | Cost | Why |
|---|---|---|---|
| Front door | Caddy | Free, open source | Names, https, automatic certificate renewal |
| Certificates | Let's Encrypt (backup: ZeroSSL) | Free | The padlock, trusted everywhere |
| Proving domain ownership | Current DNS provider's API, or a free Cloudflare account | Free | Needed to get the certificate |
| Internal names | Existing internal DNS (likely Windows Server / AD) | Already owned | `*.tools.<domain>` → `10.200.100.77`, inside the network only |
| Microsoft sign-in in front of tools | oauth2-proxy + a Microsoft Entra app registration | Free (included with Microsoft 365) | Sign-in and access logs for every tool |
| Monitoring (optional) | Uptime Kuma | Free, open source | Alerts if a tool goes down or a certificate is close to expiring |
| Running as a service (Windows only) | WinSW or NSSM | Free | Keeps Caddy running after reboots. Linux has this built in |

Notes:
- **Don't move the company's main DNS for this.** If the current provider has no API, point only
  the `_acme-challenge` verification record at a free Cloudflare zone, using a CNAME.
- **Some registrars restrict their API.** GoDaddy, for example, limits API access for smaller
  accounts. The workaround above handles this too.
- **Limit the stored DNS key.** It lives on the server and should only be able to do what renewal
  needs.

## Costs

| Item | Cost |
|---|---|
| Software, certificates and domain | $0 |
| DNS provider API | $0 (Cloudflare free plan if needed) |
| Server | $0, using the existing server or a small separate VM |
| Initial setup (names, certificate, front door for about 20 tools) | Staff time: about 1–3 days |
| Fixing hard-coded links inside tools | Staff time: a few hours per affected tool |
| Microsoft sign-in in front of tools | Staff time: about 1–2 days, plus testing |
| Ongoing | Low: certificates renew themselves; watch that renewal keeps working |

These are estimates. Actual time depends on how the server and apps are set up.

## Benefits

- **No more "Not secure" warnings.** Passwords and data are no longer sent unencrypted over store
  Wi-Fi.
- **Phone features unlock.** Browsers only allow camera, barcode scanning, copy to clipboard and
  "install as an app" on https sites. This matters for warehouse and counter tools.
- **Links that last.** If the server moves, one DNS record changes and nothing breaks.
- **Microsoft sign-in and access logs** for every tool, from one place.
- **Fewer open ports** and one place to watch traffic.
- **Readable names** instead of IP addresses and ports.

## Cons and risks

- **One point of failure.** If the front door goes down, every tool goes down. They already share
  one server, so the risk barely changes. Add an uptime monitor.
- **Certificate renewal must keep working.** If it fails silently, every tool shows a browser
  error on the same day. Monitor expiry.
- **Hard-coded links need fixing.** Tools that link to each other or call each other's APIs by IP
  address need updating, or browsers will block the insecure calls. This is the most unpredictable
  part.
- **Live-updating tools need extra setup.** Tools that update on their own, like Server Watcher,
  may need an extra setting in the front door.
- **VPN users need internal DNS.** The VPN must hand out the internal DNS, or the new names won't
  work from home.
- **A stored DNS key** sits on the server. Limit what it can do.
- **A new piece to understand.** Write it down so it isn't only in one person's head.

## Full tunnel vs split tunnel (VPN)

- **Full tunnel:** while someone is on the VPN, *all* their internet traffic goes through the
  office. They look like they're at the office.
- **Split tunnel:** only company traffic (like `10.200.100.77`) goes through the office.
  Everything else goes straight out from home.
- **How to check:** go to whatismyip.com with the VPN off, then with it on. If the address changes
  to the office's, it's full tunnel. If it stays the same, it's split tunnel.
- **Why it matters:**
  - Either way, the VPN must hand out the internal DNS, or the new names won't work from home.
  - Only full tunnel lets the Toolbox spot VPN users by their public IP address.

## Information needed (checklist for IT)

**The server (10.200.100.77)**
- [ ] Is it Windows or Linux, and which version?
- [ ] Can someone get admin access to install software?
- [ ] What runs on each port? App name, what it's built with (Node, Vite, static HTML), and how
      it's started (a service, pm2, or by hand).
- [ ] Is anything already using ports 80 or 443, like IIS?

**The network**
- [ ] Where does internal DNS live (Windows Server/AD, the router, something else), and who
      manages it?
- [ ] Which VPN product, full or split tunnel, and does it hand out the internal DNS?
- [ ] Can every store reach 10.200.100.77?

**The domain**
- [ ] Which domain to use (vmts.com, vanmarcke.com, other)?
- [ ] Who hosts its public DNS, and who has the login?
- [ ] Is that domain already used on the internal network?

**The apps**
- [ ] Who maintains each tool, and can the code be reviewed for hard-coded `10.200.100.77:port`
      links?
- [ ] Which tools already have their own login?
- [ ] Which tools update live (websockets)?

**Microsoft and people**
- [ ] Who can create app registrations in Entra?
- [ ] Who will own the front door afterwards?
- [ ] Is there a quiet time to switch over, and a tester from each department?

## What Claude can do once answers are in

- Write the Caddy setup file for every tool.
- Scan the tools' code for hard-coded addresses.
- Write step-by-step setup instructions for IT.
- Update all Toolbox links when the new names are live.
