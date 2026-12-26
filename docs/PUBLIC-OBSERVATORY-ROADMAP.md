# CyberWatch Canada — Public Observatory Master Roadmap

## Product mandate
CyberWatch Canada is a public-facing, informational and educational cyber observatory. It is not an operational intelligence platform, incident-response service, command-and-control system, private institutional portal, scanning service or surveillance product.

## Production progress — 26 December 2026

### Shipped
- Eight-destination public observatory navigation hub.
- Bilingual interactive cybersecurity learning lab.
- Public education and trust/transparency sections.
- Searchable public archive backed by connected public records.
- Archive filters for record type and publication year.
- Public archive CSV export for the currently filtered results.
- Publication-year timeline and record-type breakdown, explicitly labelled as public-record counts rather than attack counts.

### Verified in production
- Archive API returns HTTP 200 and source-linked records with a publication policy.
- Archive search returns a matching source-linked vulnerability record for a CVE identifier.
- Archive filters, publication-year timeline and CSV export control are visible and enabled.
- Latest production deployment: `91d6bb04-2371-4488-8cb3-ad059c713bcc`.

### Next build increment
- Public incident detail pages with event chronology and source evidence.
- Evidence provenance and correction history for each public record.
- Confidence-aware relationship explorer, but only where source-supported links exist.
- Interactive globe history controls connected to the public archive.

## Non-negotiable publishing principles
- Publish verified public incidents and official advisories with source links and clear timestamps.
- Keep advisories, vulnerabilities, confirmed incidents, emerging signals and analysis as distinct record types.
- Hold rumours, unsupported claims, conflicting accounts and unsupported actor attributions pending corroboration.
- Publish automatically when verification criteria are met; no manual approval gate for already verified records.
- Globe markers identify only source-supported victim/target locations. Never infer attack origin as a victim location. Do not plot a marker when location evidence is missing.
- Label confidence, evidence, uncertainty, corrections and data gaps.
- Do not imply that public reporting measures the full number of attacks or the actual security of an organization.
- Use public, licensed and privacy-respecting sources. No unauthorized scanning, private data collection or operational response workflows.

## Eight public destinations
1. National Observatory — public situation overview, source health, daily/weekly briefings.
2. Interactive Globe — satellite/terrain/night-lights modes where licensed, victim/target pins, sector layers and historical playback.
3. Threat Intelligence — incidents, advisories, vulnerabilities, publicly attributed actors, campaigns and educational technique/malware profiles.
4. Discovery Engine — searchable public archive, evidence timelines, source comparison and confidence-aware relationships.
5. Canada Explorer — provincial/territorial views, sector reporting trends and clearly caveated international comparisons.
6. AI & Learning — source-grounded public explainer, cyber museum, glossary, learning paths and safe fictional simulations.
7. Reports & Research — daily/weekly/annual public reports, interactive report builder and read-only public datasets/API.
8. Trust & Transparency — methodology, source directory, verification labels, corrections, coverage limitations and accessibility.

## Roadmap workstreams
### Phase 1 — Public observatory foundation
- Clear public identity and navigation.
- Responsive eight-destination exploration hub.
- Public education glossary and accessible terminology.
- Consistent public-only language across page sections.
- Preserve current globe and verified feed.

### Phase 2 — Discovery and historical context
- Unified searchable archive and topic filters.
- Incident chronology and historical playback.
- Public evidence timeline and source comparison.
- Topic/sector/province landing pages.

### Phase 3 — Interactive intelligence visualizations
- Confidence-aware knowledge graph.
- Incident similarity and documented campaign relationships.
- Globe layers, clustering, date slider and Canadian province exploration.
- Transparent sector reporting and national trend visualizations.

### Phase 4 — AI and education
- Source-grounded public research assistant.
- Explain-this-incident and explain-this-advisory.
- Cyber museum, learning paths, quizzes and fictional safe simulations.
- Clear AI citations and uncertainty disclosures.

### Phase 5 — Public publishing and open data
- Automated daily/weekly/monthly/annual reports.
- Public report builder and downloadable datasets.
- Read-only public API, with licensing and privacy safeguards.
- Topic subscriptions and optional public notifications.

### Phase 6 — Trust, quality and sustainability
- Source reliability and availability dashboard.
- Correction history, provenance and audit trail.
- Coverage-gap reporting and documented methodology.
- Accessibility, bilingual quality, mobile performance, resilience and continuous testing.

## First implementation increment
- Add a public observatory navigation hub with eight destinations.
- Add an interactive bilingual cyber terminology learning panel.
- Establish explicit public-only language and transparency sections.
- Keep future capabilities labelled as planned until their data sources and implementation are real.
