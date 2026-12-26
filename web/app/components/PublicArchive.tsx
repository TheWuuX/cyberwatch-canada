"use client";

import { useEffect, useMemo, useState } from "react";
import { Archive, ArrowUpRight, CalendarDays, Download, Filter, LoaderCircle, Search, ShieldCheck } from "lucide-react";

type ArchiveItem = {
  id: string;
  title: string;
  summary: string;
  url: string;
  publishedAt: string | null;
  incidentDate?: string | null;
  reportedAt?: string | null;
  category: string;
  verification: string;
  source: string;
  region?: string;
  location?: string | null;
};
type Props = { language: "en" | "fr" };
const PAGE_SIZE = 12;

function dateLabel(value: string | null, language: "en" | "fr") {
  if (!value) return language === "fr" ? "Date non précisée" : "Date not provided";
  const date = new Date(value);
  if (!Number.isFinite(date.getTime())) return language === "fr" ? "Date non précisée" : "Date not provided";
  return new Intl.DateTimeFormat(language === "fr" ? "fr-CA" : "en-CA", { dateStyle: "medium", timeZone: "UTC" }).format(date);
}

export default function PublicArchive({ language }: Props) {
  const fr = language === "fr";
  const [items, setItems] = useState<ArchiveItem[]>([]);
  const [status, setStatus] = useState<"loading" | "ready" | "unavailable">("loading");
  const [query, setQuery] = useState("");
  const [kind, setKind] = useState("all");
  const [year, setYear] = useState("all");
  const [page, setPage] = useState(0);

  useEffect(() => {
    let active = true;
    fetch("/api/archive?lang=" + language, { cache: "no-store" })
      .then((response) => { if (!response.ok) throw new Error("Archive unavailable"); return response.json(); })
      .then((data) => { if (active) { setItems(Array.isArray(data.items) ? data.items : []); setStatus("ready"); } })
      .catch(() => { if (active) setStatus("unavailable"); });
    return () => { active = false; };
  }, [language]);

  const years = useMemo(() => Array.from(new Set(items.map((item) => item.publishedAt ? new Date(item.publishedAt).getUTCFullYear().toString() : "").filter(Boolean))).sort((a,b) => Number(b)-Number(a)), [items]);
  const yearCounts = useMemo(() => years.map((value) => ({ year: value, count: items.filter((item) => item.publishedAt && new Date(item.publishedAt).getUTCFullYear().toString() === value).length })), [items, years]);
  const recordMix = useMemo(() => ({
    incidents: items.filter((item) => item.category === "Canadian incident").length,
    advisories: items.filter((item) => item.category === "Canadian advisory").length,
    vulnerabilities: items.filter((item) => item.category === "Known exploited vulnerability").length
  }), [items]);
  const filtered = useMemo(() => items.filter((item) => {
    const text = [item.title, item.summary, item.source, item.location, item.id].filter(Boolean).join(" ").toLowerCase();
    const matchesQuery = !query.trim() || text.includes(query.trim().toLowerCase());
    const matchesKind = kind === "all" || (kind === "incidents" && item.category === "Canadian incident") || (kind === "advisories" && item.category === "Canadian advisory") || (kind === "vulnerabilities" && item.category === "Known exploited vulnerability");
    const itemYear = item.publishedAt ? new Date(item.publishedAt).getUTCFullYear().toString() : "";
    return matchesQuery && matchesKind && (year === "all" || itemYear === year);
  }), [items, query, kind, year]);
  const pageCount = Math.max(1, Math.ceil(filtered.length / PAGE_SIZE));

  function exportCsv() {
    const columns = ["id", "title", "summary", "category", "verification", "publishedAt", "incidentDate", "reportedAt", "source", "region", "location", "sourceUrl"];
    const escapeCell = (value: unknown) => {
      const text = value == null ? "" : String(value);
      return '"' + text.replace(/"/g, '""') + '"';
    };
    const rows = [
      columns,
      ...filtered.map((item) => [item.id, item.title, item.summary, item.category, item.verification, item.publishedAt, item.incidentDate, item.reportedAt, item.source, item.region, item.location, item.url])
    ];
    const csv = "\uFEFF" + rows.map((row) => row.map(escapeCell).join(",")).join("\r\n");
    const blob = new Blob([csv], { type: "text/csv;charset=utf-8" });
    const objectUrl = URL.createObjectURL(blob);
    const anchor = document.createElement("a");
    anchor.href = objectUrl;
    anchor.download = "cyberwatch-canada-public-archive-" + new Date().toISOString().slice(0, 10) + ".csv";
    document.body.appendChild(anchor);
    anchor.click();
    anchor.remove();
    URL.revokeObjectURL(objectUrl);
  }

  const pageItems = filtered.slice(page * PAGE_SIZE, (page + 1) * PAGE_SIZE);

  useEffect(() => { setPage(0); }, [query, kind, year, language]);

  const labels = fr ? {
    eyebrow: "ARCHIVES ET RECHERCHE PUBLIQUE", title: "Explorer les dossiers publics",
    intro: "Recherchez les incidents canadiens vérifiés, les avis et les vulnérabilités consignés dans les sources connectées.",
    search: "Rechercher un sujet, une source ou un identifiant…", all: "Tous les dossiers", incidents: "Incidents vérifiés", advisories: "Avis", vulnerabilities: "Vulnérabilités", anyYear: "Toutes les années",
    loading: "Chargement des archives publiques…", timeline: "DOSSIERS PAR ANNÉE DE PUBLICATION", mix: "COMPOSITION DES DOSSIERS · PAS UN DÉCOMPTE D’ATTAQUES", unavailable: "Les archives sont temporairement indisponibles.", empty: "Aucun dossier ne correspond à ces filtres.", results: "dossiers publics", export: "Exporter CSV", source: "Source", open: "Lire la source", previous: "Précédent", next: "Suivant", page: "Page", verified: "Incident corroboré", confirmed: "Confirmation officielle", advisory: "Avis public", kev: "Vulnérabilité exploitée connue", caveat: "Les archives reflètent les données publiques conservées dans les sources connectées; elles ne constituent pas un registre exhaustif de toutes les cyberattaques."
  } : {
    eyebrow: "PUBLIC ARCHIVE & RESEARCH", title: "Explore public records",
    intro: "Search verified Canadian incidents, advisories and vulnerabilities retained by connected public sources.",
    search: "Search a topic, source or identifier…", all: "All records", incidents: "Verified incidents", advisories: "Advisories", vulnerabilities: "Vulnerabilities", anyYear: "All years",
    loading: "Loading public archive…", timeline: "RECORDS BY PUBLICATION YEAR", mix: "RECORD MIX · NOT AN ATTACK COUNT", unavailable: "The archive is temporarily unavailable.", empty: "No records match these filters.", results: "public records", export: "Export CSV", source: "Source", open: "Read source", previous: "Previous", next: "Next", page: "Page", verified: "Corroborated incident", confirmed: "Official confirmation", advisory: "Public advisory", kev: "Known exploited vulnerability", caveat: "The archive reflects public data retained by connected sources; it is not a complete register of every cyberattack."
  };

  return (
    <section id="public-archive" className="cw-archive-panel" aria-labelledby="cw-archive-title">
      <div className="cw-archive-heading">
        <div><span className="cw-kicker"><Archive size={12}/> {labels.eyebrow}</span><h2 id="cw-archive-title">{labels.title}</h2><p>{labels.intro}</p></div>
        <div className="cw-archive-actions">
          <div className="cw-archive-count"><strong>{status === "ready" ? filtered.length.toLocaleString() : "—"}</strong><span>{labels.results}</span></div>
          <button className="cw-archive-export" type="button" onClick={exportCsv} disabled={status !== "ready" || filtered.length === 0}><Download size={14}/>{labels.export}</button>
        </div>
      </div>
      <div className="cw-archive-controls">
        <label className="cw-archive-search"><Search size={16}/><input value={query} onChange={(event) => setQuery(event.target.value)} placeholder={labels.search}/></label>
        <label className="cw-archive-select"><Filter size={14}/><select value={kind} onChange={(event) => setKind(event.target.value)}><option value="all">{labels.all}</option><option value="incidents">{labels.incidents}</option><option value="advisories">{labels.advisories}</option><option value="vulnerabilities">{labels.vulnerabilities}</option></select></label>
        <label className="cw-archive-select"><CalendarDays size={14}/><select value={year} onChange={(event) => setYear(event.target.value)}><option value="all">{labels.anyYear}</option>{years.map((value) => <option key={value} value={value}>{value}</option>)}</select></label>
      </div>
      {status === "ready" && <div className="cw-archive-overview">
        <div className="cw-archive-mix">
          <span>{labels.mix}</span>
          <div><strong>{recordMix.incidents.toLocaleString()}</strong><small>{labels.incidents}</small></div>
          <div><strong>{recordMix.advisories.toLocaleString()}</strong><small>{labels.advisories}</small></div>
          <div><strong>{recordMix.vulnerabilities.toLocaleString()}</strong><small>{labels.vulnerabilities}</small></div>
        </div>
        <div className="cw-archive-timeline">
          <span>{labels.timeline}</span>
          <div>{yearCounts.map((point) => <button type="button" key={point.year} className={year === point.year ? "active" : ""} onClick={() => setYear(year === point.year ? "all" : point.year)}><strong>{point.year}</strong><small>{point.count.toLocaleString()}</small></button>)}</div>
        </div>
      </div>}
      {status === "loading" ? <div className="cw-archive-state"><LoaderCircle className="spin" size={20}/>{labels.loading}</div> :
        status === "unavailable" ? <div className="cw-archive-state">{labels.unavailable}</div> :
        pageItems.length === 0 ? <div className="cw-archive-state">{labels.empty}</div> :
        <div className="cw-archive-results">{pageItems.map((item) => {
          const isIncident = item.category === "Canadian incident";
          const isAdvisory = item.category === "Canadian advisory";
          const badge = isIncident ? (item.verification === "confirmed-incident" ? labels.confirmed : labels.verified) : isAdvisory ? labels.advisory : labels.kev;
          return <article className="cw-archive-item" key={item.id + item.category}>
            <div className="cw-archive-item-meta"><span className={isIncident ? "incident" : "signal"}>{badge}</span><time>{dateLabel(item.incidentDate || item.publishedAt, language)}</time></div>
            <h3>{isIncident ? <a href={`/incidents/${encodeURIComponent(item.id)}`}>{item.title}<ArrowUpRight size={13}/></a> : <a href={item.url} target="_blank" rel="noreferrer">{item.title}<ArrowUpRight size={13}/></a>}</h3>
            {item.summary && <p>{item.summary}</p>}
            <div className="cw-archive-source"><span>{labels.source}: {item.source}</span>{item.location && <span>{item.location}</span>}</div>
          </article>;
        })}</div>}
      {status === "ready" && filtered.length > 0 && <div className="cw-archive-pagination"><span>{labels.page} {page + 1} / {pageCount}</span><div><button disabled={page === 0} onClick={() => setPage((value) => Math.max(0, value - 1))}>{labels.previous}</button><button disabled={page + 1 >= pageCount} onClick={() => setPage((value) => Math.min(pageCount - 1, value + 1))}>{labels.next}</button></div></div>}
      <p className="cw-archive-caveat"><ShieldCheck size={14}/>{labels.caveat}</p>
    </section>
  );
}
