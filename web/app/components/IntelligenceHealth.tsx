"use client";

import { useEffect, useState } from "react";
import { Activity, AlertTriangle, CheckCircle2, Clock3, Database, RefreshCw, ShieldCheck } from "lucide-react";

type Health = {
  status: string; generatedAt: string;
  candidates: { pending: number; verified: number; rejected: number; total: number };
  sources: { online: number; total: number; stale: number; unavailable: number; items: Array<{key:string;name:string;status:string;lastCheckedAt:string|null;lastSuccessAt:string|null;recordsSeen:number;error:string|null;stale:boolean}> };
  latestRun: {id:number;startedAt:string;finishedAt:string|null;status:string;inserted:number;updated:number;errors:number;details:any}|null;
  recentRuns: Array<{id:number;startedAt:string;finishedAt:string|null;status:string;inserted:number;updated:number;errors:number;details:any}>;
  evidence: {total:number;independent:number;independentPublisherGroups:number};
  policy: string;
};

function date(value:string|null|undefined) {
  if (!value) return "—";
  const parsed = new Date(value);
  return Number.isNaN(parsed.getTime()) ? "—" : parsed.toLocaleString("en-CA",{dateStyle:"medium",timeStyle:"short",timeZone:"UTC"})+" UTC";
}

export default function IntelligenceHealth() {
  const [data,setData] = useState<Health|null>(null);
  const [loading,setLoading] = useState(true);
  const [error,setError] = useState("");
  async function refresh() {
    setLoading(true); setError("");
    try {
      const response = await fetch("/api/intelligence",{cache:"no-store"});
      if (!response.ok) throw new Error("Intelligence health endpoint unavailable");
      setData(await response.json());
    } catch (err) { setError(err instanceof Error ? err.message : "Unable to load intelligence health."); }
    finally { setLoading(false); }
  }
  useEffect(()=>{void refresh();},[]);
  const run = data?.latestRun;
  return <section className="cw-intel-ops" aria-label="Intelligence operations">
    <div className="cw-intel-ops-head">
      <div><span className="cw-kicker">INTELLIGENCE FOUNDATION</span><h2>Collection & verification health</h2><p>Operational transparency across incident review, source coverage and automated ingestion.</p></div>
      <button className="cw-refresh" onClick={()=>void refresh()} disabled={loading} aria-label="Refresh intelligence health">{loading?<Activity size={16}/>:<RefreshCw size={16}/>}</button>
    </div>
    {error ? <div className="cw-intel-error"><AlertTriangle size={16}/>{error}</div> : !data ? <p className="cw-intel-muted">Loading intelligence health…</p> : <>
      <div className="cw-intel-kpis">
        <article><span>Pending review</span><strong>{data.candidates.pending.toLocaleString()}</strong><small>Not published as verified incidents</small></article>
        <article><span>Verified incidents</span><strong>{data.candidates.verified.toLocaleString()}</strong><small>Only eligible verified records enter incident totals</small></article>
        <article><span>Healthy sources</span><strong>{data.sources.online}/{data.sources.total}</strong><small>{data.sources.unavailable} unavailable · {data.sources.stale} stale</small></article>
        <article><span>Evidence records</span><strong>{data.evidence.total.toLocaleString()}</strong><small>{data.evidence.independentPublisherGroups} independent publisher groups represented</small></article>
      </div>
      <div className="cw-intel-columns">
        <div className="cw-intel-subpanel">
          <div className="cw-intel-subhead"><Database size={15}/><strong>Source reliability</strong><span>{data.sources.online}/{data.sources.total} healthy</span></div>
          <div className="cw-intel-source-list">{data.sources.items.map(source=><div className="cw-intel-source" key={source.key}>
            <span className={source.status==="online"&&!source.stale?"good":"bad"}/>
            <div><strong>{source.name}</strong><small>{source.error || (source.stale?"Last check is stale":"Last checked "+date(source.lastCheckedAt))}</small></div>
            <em>{source.status==="online"&&!source.stale?"HEALTHY":source.stale?"STALE":"ISSUE"}</em>
          </div>)}</div>
        </div>
        <div className="cw-intel-subpanel">
          <div className="cw-intel-subhead"><Activity size={15}/><strong>Ingestion pipeline</strong><span>{run ? "Run #"+run.id : "No runs"}</span></div>
          {run ? <><div className="cw-intel-run-status"><span className={run.status==="success"?"good":"warn"}/><strong>{run.status.toUpperCase()}</strong><small>{date(run.startedAt)}</small></div>
            <div className="cw-intel-run-grid"><span>Inserted <b>{run.inserted}</b></span><span>Updated <b>{run.updated}</b></span><span>Errors <b>{run.errors}</b></span></div>
            <p className="cw-intel-muted">Latest run details are retained for operational review. Global vulnerability catalogue updates are not counted as Canadian incidents.</p>
          </> : <p className="cw-intel-muted">No ingestion run has been recorded yet.</p>}
          <div className="cw-intel-policy"><ShieldCheck size={15}/><span>Publication gate active: pending claims remain unpublished until they meet the evidence policy.</span></div>
        </div>
      </div>
      <div className="cw-intel-foot"><span><Clock3 size={13}/> Snapshot generated {date(data.generatedAt)}</span><span>{data.candidates.total.toLocaleString()} total candidates tracked</span></div>
    </>}
  </section>;
}
