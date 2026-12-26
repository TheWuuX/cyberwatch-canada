"use client";

import { useEffect, useState } from "react";
import { useParams } from "next/navigation";
import { ArrowLeft, ArrowUpRight, CalendarClock, CheckCircle2, Clock3, FileSearch, ShieldCheck } from "lucide-react";
import "./IncidentProfile.css";

type Evidence = { id: string; name: string; url: string; type: string; kind: string; excerpt: string; publishedAt: string | null; retrievedAt: string; independentOfPrimary: boolean; publisherGroup: string | null };
type Incident = { id: string; title: string; summary: string; organization: string | null; category: string; incidentDate: string | null; discoveredAt: string; reportedAt: string | null; publishedAt: string | null; updatedAt: string; location: string | null; locationPrecision: string | null; confidenceScore: number; verificationBasis: string };
type Payload = { status: string; incident: Incident; evidence: Evidence[]; timeline: { date: string; label: string; source?: string; url?: string }[]; policy: string };

export default function IncidentProfilePage() {
  const params = useParams<{ id: string }>();
  const [data, setData] = useState<Payload | null>(null);
  const [status, setStatus] = useState<"loading" | "ready" | "missing" | "unavailable">("loading");
  const [language, setLanguage] = useState<"en" | "fr">("en");
  const fr = language === "fr";

  useEffect(() => { if (typeof navigator !== "undefined" && navigator.language.toLowerCase().startsWith("fr")) setLanguage("fr"); }, []);
  useEffect(() => {
    let active = true;
    fetch("/api/incidents/" + encodeURIComponent(params.id), { cache: "no-store" })
      .then(async (response) => { if (response.status === 404) throw new Error("missing"); if (!response.ok) throw new Error("unavailable"); return response.json(); })
      .then((payload) => { if (active) { setData(payload); setStatus("ready"); } })
      .catch((error) => { if (active) setStatus(error.message === "missing" ? "missing" : "unavailable"); });
    return () => { active = false; };
  }, [params.id]);

  const labels = fr ? {
    back: "Retour à l’observatoire", eyebrow: "PROFIL PUBLIC D’INCIDENT", loading: "Chargement du dossier vérifié…",
    missing: "Ce dossier public vérifié est introuvable.", unavailable: "Le profil d’incident est temporairement indisponible.",
    verified: "Incident vérifié", official: "Confirmation officielle", corroborated: "Corroboration indépendante",
    summary: "Résumé public", chronology: "Chronologie publique", evidence: "Sources et éléments de preuve",
    noEvidence: "Aucune source publique détaillée n’est disponible pour le moment.",
    incident: "Incident", discovered: "Découvert", reported: "Signalé", source: "Publication de la source", updated: "Dossier mis à jour",
    location: "Lieu touché documenté", confidence: "Indice interne de confiance", caveat: "Cet indice soutient le processus de vérification; il ne représente pas la gravité de l’incident ni le risque pour le public.",
    independent: "Source indépendante", primary: "Source primaire", sourceDate: "Date de publication non précisée",
    policy: "Méthodologie et limites", language: "English"
  } : {
    back: "Back to observatory", eyebrow: "PUBLIC INCIDENT PROFILE", loading: "Loading verified public record…",
    missing: "This verified public record could not be found.", unavailable: "The incident profile is temporarily unavailable.",
    verified: "Verified incident", official: "Official confirmation", corroborated: "Independent corroboration",
    summary: "Public summary", chronology: "Public chronology", evidence: "Sources & supporting evidence",
    noEvidence: "No detailed public source records are available yet.",
    incident: "Incident", discovered: "Discovered", reported: "Reported", source: "Source publication", updated: "Record updated",
    location: "Documented affected location", confidence: "Internal verification score", caveat: "This score supports the verification process; it is not an incident severity rating or a measure of public risk.",
    independent: "Independent source", primary: "Primary source", sourceDate: "Publication date not provided",
    policy: "Methodology & limitations", language: "Français"
  };
  const date = (value: string | null) => value ? new Intl.DateTimeFormat(fr ? "fr-CA" : "en-CA", { dateStyle: "medium", timeZone: "UTC" }).format(new Date(value)) : "—";
  const timelineLabel = (label: string) => label === "incident" ? labels.incident : label === "discovered" ? labels.discovered : label === "reported" ? labels.reported : label === "record-updated" ? labels.updated : labels.source;

  return <main className="cw-incident-page">
    <header className="cw-incident-top"><a href="/">{<ArrowLeft size={15}/>} {labels.back}</a><button type="button" onClick={() => setLanguage(fr ? "en" : "fr")}>{labels.language}</button></header>
    {status === "loading" ? <div className="cw-incident-state"><Clock3 size={20}/>{labels.loading}</div> :
      status !== "ready" || !data ? <div className="cw-incident-state">{status === "missing" ? labels.missing : labels.unavailable}</div> :
      <article>
        <div className="cw-incident-kicker"><ShieldCheck size={14}/>{labels.eyebrow}</div>
        <div className="cw-incident-hero">
          <span className="cw-incident-badge"><CheckCircle2 size={13}/>{labels.verified}</span>
          <h1>{data.incident.title}</h1>
          <p>{data.incident.organization || data.incident.category}</p>
          <div className="cw-incident-meta">
            {data.incident.incidentDate && <span><CalendarClock size={13}/>{date(data.incident.incidentDate)}</span>}
            {data.incident.location && <span>{labels.location}: {data.incident.location}</span>}
          </div>
        </div>
        <section className="cw-incident-section">
          <h2>{labels.summary}</h2><p>{data.incident.summary || (fr ? "Aucun résumé public supplémentaire n’est disponible." : "No additional public summary is available.")}</p>
        </section>
        <section className="cw-incident-section">
          <h2><Clock3 size={17}/>{labels.chronology}</h2>
          <ol className="cw-incident-timeline">{data.timeline.map((event, index) => <li key={index}><time>{date(event.date)}</time><div><strong>{timelineLabel(event.label)}</strong>{event.source && <span>{event.source}</span>}{event.url && <a href={event.url} target="_blank" rel="noreferrer">{fr ? "Consulter la source" : "Open source"} <ArrowUpRight size={12}/></a>}</div></li>)}</ol>
        </section>
        <section className="cw-incident-section">
          <h2><FileSearch size={17}/>{labels.evidence}</h2>
          <div className="cw-incident-evidence">
            {data.evidence.length ? data.evidence.map((item) => <div className="cw-incident-evidence-item" key={item.id}>
              <div><span>{item.kind.replaceAll("_", " ")}</span><span>{item.independentOfPrimary ? labels.independent : labels.primary}</span></div>
              <h3>{item.name}</h3>
              {item.excerpt && <p>{item.excerpt}</p>}
              <small>{date(item.publishedAt)} · {item.type.replaceAll("_", " ")}</small>
              <a href={item.url} target="_blank" rel="noreferrer">{fr ? "Consulter la source originale" : "Open original source"} <ArrowUpRight size={12}/></a>
            </div>) : <p>{labels.noEvidence}</p>}
          </div>
        </section>
        <section className="cw-incident-section cw-incident-method">
          <h2>{labels.policy}</h2>
          <p>{data.policy}</p>
          <p>{data.incident.verificationBasis === "official-confirmation" ? labels.official : labels.corroborated}</p>
          <p>{labels.confidence}: {data.incident.confidenceScore}/100. {labels.caveat}</p>
        </section>
      </article>}
  </main>;
}
