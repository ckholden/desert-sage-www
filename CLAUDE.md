# Claude Code Instructions - Desert Sage WWW

## Project Overview
Desert Sage Rentals marketing website. Static HTML/CSS/JS, no build step.

**Production URL:** https://desertsagerentals.com
**Repo:** https://github.com/ckholden/desert-sage-www
**Hosting:** GitHub Pages (auto-deploy on push to main)
**Domain DNS:** Managed via Squarespace

## Permissions - FULL ACCESS GRANTED
Claude can execute commands, make changes, and deploy without asking. Push to `main` triggers GitHub Pages deploy.

## Site Structure

| Page | File |
|------|------|
| Home | `index.html` |
| About | `about.html` |
| Reviews | `reviews.html` |
| Contact | `contact.html` |
| Rental Analysis | `rental-analysis.html` |
| Service Area (owners) | `service-area.html` |
| Owner FAQ | `faqs.html` |
| Styles | `styles.css` |

## Key Notes
- Google Fonts: Cormorant Garamond (headings) + DM Sans (body)
- Grayscale palette, minimalist design
- Contact form via Formspree (`mjgenydq`), straight to email (Dec 6 2026: moved back off DSR Tasks for spam). The rental-analysis form went back to Formspree too (Dec 7 2026); the DSR Tasks `/api/public/contact` address is turned off.
- Reviews via Trustindex widget embed (`80b094058f3034314226dddb778`)
- Homepage has JSON-LD LocalBusiness schema
- **Nav must be updated in ALL HTML files when changed**
- **Unlisted availability page `/availability/` (Sep 30 2026)** — for contractors and friends; share `https://desertsagerentals.com/availability/?p=<lodgify id>` for one house. Data is live from `https://tasks.desertsagerentals.com/api/public/availability` (see desert-sage-tasks CLAUDE.md). Keep it OUT of the nav, sitemap and robots.txt (a robots.txt Disallow would publish the path); it carries `noindex`. New houses appear on their own; `properties.json` only adds nicer names/photos for ids it knows. Local preview reads `availability/_dev-sample.json` (gitignored) because prod CORS only allows desertsagerentals.com. No placeholder attributes (site rule).
- **Service Area and FAQ pages BACK (Dec 5 2026)**, in the Dec 1 design. Christian: growth is on again, "Turn them back on and clean up and SEO as needed". They were retired Sep 21 (commit 07b7a21). Header nav has one owner item, "Owners" (to /service-area); the footer Company column has Service area, Owner FAQ and Free rental analysis. The FAQ answers and its FAQPage JSON-LD must say the same thing: change both together. Owner portal copy must never mention statements or money (the portal shows no financials). Management area = Prineville/Crook County and Central Oregon, plus Arlington (Gilliam County); elsewhere in Oregon = new-host consulting only.

## Related Subdomains
- `book.desertsagerentals.com` CNAME → Lodgify (booking engine)
- `tasks.desertsagerentals.com` CNAME → Railway (desert-sage-tasks)
- `portal.desertsagerentals.com` CNAME → Railway (owner portal, same app as tasks)

## DNS Records (Squarespace)
- `@` A → 185.199.108-111.154 (GitHub Pages)
- `www` CNAME → `ckholden.github.io`
- `book` CNAME → `app.lodgify.com`
- `tasks` CNAME → `desert-sage-tasks-production.up.railway.app`
- `portal` CNAME → `js32pgrg.up.railway.app`
- `_railway.portal` TXT → `js32pgrg.up.railway.app` (Railway domain verification)
