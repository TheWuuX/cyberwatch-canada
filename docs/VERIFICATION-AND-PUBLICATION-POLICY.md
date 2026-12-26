# CyberWatch Canada — Verification and Automatic Publication Policy

## Decision
CyberWatch Canada automatically publishes all and only verified records. No human approval is required for records that pass the publication rules.

## Automatic publication
A record may be published when it is directly supported by an authoritative primary source, such as:
- Canadian Centre for Cyber Security alerts and advisories.
- Canadian federal, provincial, territorial, or municipal government cyber incident notices.
- Official vendor security advisories and incident notices.
- CISA Known Exploited Vulnerabilities (KEV) entries, classified as exploited vulnerabilities rather than as confirmed attacks against Canadian organizations.
- Other national CERT/CSIRT advisories, with the issuing authority identified.

## Never auto-publish as fact
- Social media claims, anonymous posts, rumours, or uncorroborated media reports.
- Threat actor claims that a named organization was breached, unless independently confirmed by the victim organization or a competent authority.
- Attribution to a threat actor based only on an actor's own claim or weak indicators.
- Conflicting or ambiguous reports.

These may be retained in a private review queue in a future phase, but must not appear as verified public incidents.

## Record requirements
Every public record must include a stable source URL, source organization, source publication/update timestamp when available, ingestion timestamp, category, verification basis, and last-checked timestamp. Unknown dates must remain unknown; never infer them.

## Important category distinction
An official vulnerability advisory or a CISA KEV listing is not proof that a Canadian organization was attacked. Keep vulnerability disclosures, exploited-vulnerability catalog entries, official incident confirmations, and threat-actor claims as distinct record types.

## Current implementation boundary
The initial API endpoint queries the Canadian Cyber Centre Atom feed and CISA KEV JSON catalog. It returns source-backed advisories and exploited-vulnerability entries. It does not yet provide durable incident storage, deduplication history, alert delivery, or a comprehensive Canadian breach/incident feed. Those require a database, scheduled ingestion, and additional primary-source integrations.
