import type { ReactNode } from "react";
import type { Guide, MilestoneGuide } from "../lib/types";

/** Renders `code` and **bold** inside guide text. */
export function Rich({ text }: { text: string }) {
  const out: ReactNode[] = [];
  text.split(/(`[^`]+`)/g).forEach((part, i) => {
    if (part.startsWith("`") && part.endsWith("`") && part.length > 1) { out.push(<code key={i}>{part.slice(1, -1)}</code>); return; }
    part.split(/(\*\*[^*]+\*\*)/g).forEach((p, j) => {
      if (p.startsWith("**") && p.endsWith("**") && p.length > 4) out.push(<b key={`${i}-${j}`}>{p.slice(2, -2)}</b>);
      else if (p) out.push(p);
    });
  });
  return <>{out}</>;
}

export function GuideView({ guide, id }: { guide: Guide; id?: string }) {
  return (
    <div className="guide" id={id}>
      <ol>{guide.steps.map((s, i) => <li key={i}><Rich text={s} /></li>)}</ol>
      <p className="gdone"><b>Done when:</b> <Rich text={guide.doneWhen} /></p>
      {guide.tip ? <p className="gtip"><b>Tip:</b> <Rich text={guide.tip} /></p> : null}
    </div>
  );
}

export function MilestoneGuideView({ guide, label, id }: { guide: MilestoneGuide; label: string; id?: string }) {
  return (
    <div className="guide mguide" id={id}>
      <p className="ggoal"><b>{label}:</b> <Rich text={guide.goal} /></p>
      <ol>{guide.steps.map((s, i) => <li key={i}><Rich text={s} /></li>)}</ol>
      <p className="gdone"><b>Done when:</b> <Rich text={guide.doneWhen} /></p>
    </div>
  );
}
