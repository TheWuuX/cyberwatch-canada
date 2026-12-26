"use client";

import { useState } from "react";
import {
  ArrowRight, BookOpen, BrainCircuit, ChartNoAxesCombined, Globe2,
  History, LibraryBig, MapPinned, Newspaper, Search, ShieldCheck, Sparkles
} from "lucide-react";

type Language = "en" | "fr";

const terms = {
  en: [
    { term: "Ransomware", category: "Malware", definition: "Malicious software that blocks access to data or systems, commonly by encrypting files, and demands payment. Paying does not guarantee recovery." },
    { term: "Zero-day vulnerability", category: "Vulnerability", definition: "A software flaw that is exploited before a fix is available or before defenders have had a meaningful opportunity to apply one." },
    { term: "Phishing", category: "Social engineering", definition: "A deceptive message or website designed to persuade someone to reveal information, open a harmful attachment or visit an unsafe link." },
    { term: "Known exploited vulnerability", category: "Public advisory", definition: "A vulnerability for which credible evidence of exploitation exists. A catalogue entry is a warning signal, not proof that a particular Canadian organization was affected." },
    { term: "Threat actor attribution", category: "Evidence", definition: "An assessment linking activity to a person or group. Attribution can be uncertain and should be accompanied by evidence, caveats and confidence." },
    { term: "Multi-factor authentication", category: "Protection", definition: "A sign-in method requiring more than one kind of proof, making a stolen password less likely to be sufficient for account access." }
  ],
  fr: [
    { term: "Rançongiciel", category: "Logiciel malveillant", definition: "Logiciel malveillant qui bloque l’accès aux données ou aux systèmes, souvent en chiffrant les fichiers, puis exige un paiement. Le paiement ne garantit pas la récupération." },
    { term: "Vulnérabilité de type zero-day", category: "Vulnérabilité", definition: "Faille logicielle exploitée avant qu’un correctif soit disponible ou avant que les défenseurs aient eu une réelle possibilité de l’appliquer." },
    { term: "Hameçonnage", category: "Ingénierie sociale", definition: "Message ou site trompeur visant à amener une personne à révéler des renseignements, ouvrir une pièce jointe dangereuse ou visiter un lien non sécuritaire." },
    { term: "Vulnérabilité exploitée connue", category: "Avis public", definition: "Vulnérabilité pour laquelle il existe des preuves crédibles d’exploitation. Une inscription au catalogue est un signal d’alerte, pas la preuve qu’une organisation canadienne précise a été touchée." },
    { term: "Attribution à un acteur de menace", category: "Preuve", definition: "Évaluation qui associe une activité à une personne ou à un groupe. L’attribution peut être incertaine et doit présenter les preuves, les réserves et le niveau de confiance." },
    { term: "Authentification multifacteur", category: "Protection", definition: "Méthode de connexion qui exige plus d’un type de preuve, de sorte qu’un mot de passe volé ne suffit généralement pas à accéder au compte." }
  ]
};

export default function PublicObservatoryHub({ language }: { language: Language }) {
  const fr = language === "fr";
  const [activeTerm, setActiveTerm] = useState(0);
  const cards = fr ? [
    { href: "#dashboard", icon: ChartNoAxesCombined, title: "L’Observatoire", desc: "Aperçu national, état des sources et faits saillants publics.", tag: "VUE NATIONALE" },
    { href: "#map", icon: Globe2, title: "Le globe interactif", desc: "Explorer les lieux documentés des victimes et des cibles.", tag: "EXPLORATION 3D" },
    { href: "#feed", icon: Newspaper, title: "Fil des menaces", desc: "Incidents corroborés, avis et vulnérabilités clairement distingués.", tag: "MISES À JOUR" },
    { href: "#situation-room", icon: BrainCircuit, title: "Contexte & tendances", desc: "Secteurs, signaux publics et limites des données disponibles.", tag: "ANALYSE PUBLIQUE" },
    { href: "#coverage", icon: History, title: "Rapports & archives", desc: "Tendances historiques et rapports fondés sur les sources.", tag: "HISTORIQUE" },
    { href: "#resources", icon: BookOpen, title: "Centre éducatif", desc: "Comprendre les menaces et les concepts de cybersécurité.", tag: "APPRENTISSAGE" },
    { href: "#learning-lab", icon: Search, title: "Laboratoire de découverte", desc: "Explorer les notions essentielles avec des explications simples.", tag: "DÉCOUVERTE" },
    { href: "#about", icon: ShieldCheck, title: "Confiance & transparence", desc: "Vérification, sources, corrections et méthodologie.", tag: "NOS PRINCIPES" }
  ] : [
    { href: "#dashboard", icon: ChartNoAxesCombined, title: "The Observatory", desc: "National overview, source health and public highlights.", tag: "NATIONAL VIEW" },
    { href: "#map", icon: Globe2, title: "Interactive Globe", desc: "Explore documented victim and target locations.", tag: "3D EXPLORATION" },
    { href: "#feed", icon: Newspaper, title: "Threat Feed", desc: "Corroborated incidents, advisories and vulnerabilities kept distinct.", tag: "LATEST UPDATES" },
    { href: "#situation-room", icon: BrainCircuit, title: "Context & Trends", desc: "Sectors, public signals and the limits of available data.", tag: "PUBLIC ANALYSIS" },
    { href: "#coverage", icon: History, title: "Reports & Archive", desc: "Historical reporting trends and source-linked reports.", tag: "HISTORY" },
    { href: "#resources", icon: BookOpen, title: "Education Centre", desc: "Understand cyber threats and essential security concepts.", tag: "LEARNING" },
    { href: "#learning-lab", icon: Search, title: "Discovery Lab", desc: "Explore essential concepts through clear explanations.", tag: "DISCOVERY" },
    { href: "#about", icon: ShieldCheck, title: "Trust & Transparency", desc: "Verification, sources, corrections and methodology.", tag: "OUR PRINCIPLES" }
  ];

  return (
    <section className="cw-observatory-hub" aria-labelledby="cw-observatory-title">
      <div className="cw-observatory-heading">
        <div>
          <span className="cw-kicker">{fr ? "EXPLORE CYBERWATCH CANADA" : "EXPLORE CYBERWATCH CANADA"}</span>
          <h2 id="cw-observatory-title">{fr ? "Un observatoire. Huit façons d’explorer." : "One observatory. Eight ways to explore."}</h2>
          <p>{fr ? "Un espace public pour comprendre les cybermenaces, explorer les faits et apprendre à partir de sources transparentes." : "A public space to understand cyber threats, explore the evidence and learn from transparent sources."}</p>
        </div>
        <div className="cw-observatory-mark"><Globe2 size={25}/><span>{fr ? "PUBLIC · ÉDUCATIF · SOURCÉ" : "PUBLIC · EDUCATIONAL · SOURCED"}</span></div>
      </div>

      <div className="cw-observatory-grid">
        {cards.map(({ href, icon: Icon, title, desc, tag }, index) => (
          <a className="cw-observatory-card" href={href} key={href}>
            <span className="cw-observatory-card-top"><Icon size={19}/><small>{String(index + 1).padStart(2, "0")}</small></span>
            <span className="cw-observatory-card-tag">{tag}</span>
            <strong>{title}</strong>
            <span className="cw-observatory-card-desc">{desc}</span>
            <span className="cw-observatory-card-link">{fr ? "Explorer" : "Explore"} <ArrowRight size={13}/></span>
          </a>
        ))}
      </div>

      <div className="cw-learning-lab" id="learning-lab">
        <div className="cw-learning-lab-intro">
          <span className="cw-kicker"><Sparkles size={12}/> {fr ? "APPRENDRE EN EXPLORANT" : "LEARN AS YOU EXPLORE"}</span>
          <h3>{fr ? "Laboratoire de découverte cyber" : "Cyber discovery lab"}</h3>
          <p>{fr ? "Des explications courtes pour rendre les sujets techniques plus accessibles. Sélectionnez un concept." : "Short explanations that make technical subjects easier to understand. Select a concept."}</p>
        </div>
        <div className="cw-learning-terms" role="tablist" aria-label={fr ? "Concepts de cybersécurité" : "Cybersecurity concepts"}>
          {terms[language].map((item, index) => (
            <button key={item.term} role="tab" aria-selected={activeTerm === index} className={activeTerm === index ? "active" : ""} onClick={() => setActiveTerm(index)}>
              <span>{item.term}</span><small>{item.category}</small>
            </button>
          ))}
        </div>
        <article className="cw-learning-definition" role="tabpanel">
          <span>{fr ? "CONCEPT EXPLIQUÉ" : "CONCEPT EXPLAINED"}</span>
          <h4>{terms[language][activeTerm].term}</h4>
          <p>{terms[language][activeTerm].definition}</p>
        </article>
      </div>
      <p className="cw-observatory-footnote"><ShieldCheck size={14}/>{fr ? "Les explications sont éducatives. Les avis, vulnérabilités et incidents confirmés sont présentés comme des catégories distinctes." : "Explanations are educational. Advisories, vulnerabilities and confirmed incidents are presented as distinct categories."}</p>
    </section>
  );
}
