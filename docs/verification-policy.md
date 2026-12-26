# CyberWatch Canada — publication and verification policy

## Publication rule
Automatically publish records that are directly present in an authoritative source feed configured by the project. A source-backed record verifies that the source published the advisory or catalogue entry; it does **not** by itself prove a separate real-world incident, attribution, impact, or compromise in Canada.

## Record classes
- **Canadian advisory:** an alert/advisory published by the Canadian Centre for Cyber Security (CCCS).
- **Known exploited vulnerability:** a CVE listed in CISA's Known Exploited Vulnerabilities (KEV) catalogue. This is an international vulnerability record, not a Canadian incident.
- **Confirmed incident:** reserved for an incident explicitly confirmed by a competent authority or corroborated by at least two independent, credible sources. This class is not inferred from a vulnerability or advisory.
- **Unverified claim:** rumours, social posts, unsupported actor claims, and conflicting reports. These are excluded from the public verified feed.

## Required metadata
Every public item must retain its source name, source URL, source publication/update date when available, category, geographic scope, and the time CyberWatch Canada last checked its sources.

## Current connected sources
1. Canadian Centre for Cyber Security alerts and advisories: https://www.cyber.gc.ca/en/alerts-advisories/
2. CISA Known Exploited Vulnerabilities catalogue: https://www.cisa.gov/known-exploited-vulnerabilities-catalog
3. NVD CVE details for individual vulnerability records: https://nvd.nist.gov/

## Limitations
The application includes a Neon Postgres schema and an authenticated scheduled ingestion endpoint. Once DATABASE_URL and CRON_SECRET are attached to the Vercel project and the Neon resource is provisioned for that project, Vercel can ingest the configured official feeds once daily on the current Vercel Hobby plan (12:00 UTC); upgrading Vercel to Pro allows a more frequent schedule and retain records, source health, and ingestion history. Until the database connection is active, the public API falls back to reading the authoritative feeds directly. Source outages are reported as partial availability; missing data must never be interpreted as no threats. AI-enabled attacks, ransomware events, Quebec-specific incidents, and critical-infrastructure incidents are not separately asserted unless a configured source explicitly reports them.

## Language
The CCCS feed can be requested in English or French. UI labels are bilingual. Some source titles and summaries remain in the language supplied by the source.
