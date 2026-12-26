# Canada Earth Observatory

**A Living View of Canada** — a public-facing, informational and educational observatory for weather, Earth systems, climate and nature across Canada's 10 provinces and 3 territories.

## Product principles
- Canada and its provinces and territories are the primary focus; global context is secondary.
- Public information only. This is not an emergency-response, operational or coordination service.
- Distinguish observations, forecasts, official warnings, satellite detections and modelled estimates.
- Show source, timestamp, update cadence and coverage limitations for every data product.
- Never fabricate a reading when a source is unavailable. Link to the issuing authority for official warnings.

## Initial source catalogue
- Environment and Climate Change Canada / Meteorological Service of Canada GeoMet: https://api.weather.gc.ca/
- Canadian Wildland Fire Information System: https://cwfis.cfs.nrcan.gc.ca/
- Earthquakes Canada: https://earthquakescanada.nrcan.gc.ca/
- Fisheries and Oceans Canada: https://www.dfo-mpo.gc.ca/

## Web development
```bash
cd web
npm install
npm run dev
```

The initial interface establishes the Canada-first 3D globe, all 13 region selectors, observatory layer navigation, and source transparency framework. Live feeds are integrated only after endpoint, licensing, update cadence and data semantics have been verified.
