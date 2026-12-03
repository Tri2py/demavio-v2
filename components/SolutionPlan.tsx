import { useTranslation } from "./Preferences";
import { Icon } from "./Icon";
import type { Solution } from "@/server/solution";

/** Presentation only: the parent owns provider calls, consent and submission. */
export function SolutionPlan({solution,busy,onProceed}:{solution:Solution;busy:boolean;onProceed:()=>void}) {
  const tr=useTranslation();
  const sections=[
    ["proposed_features","ماذا يتضمن الحل؟"], ["workflow","كيف سيعمل؟"],
    ["implementation_steps","كيف ننفذه لك؟"], ["expected_benefits","الفائدة المتوقعة"],
    ["assumptions","افتراضات نراجعها معك"], ["open_questions","تفاصيل تحتاج توضيحًا"],
  ] as const;
  return <article className="assistant-result solution-plan" aria-labelledby="solution-title">
    <header className="solution-heading">
      <span className="solution-emblem" aria-hidden="true"><Icon name="spark" /></span>
      <div><p className="solution-eyebrow">{tr("حل مقترح لمشكلتك")}</p><h3 id="solution-title">{solution.title}</h3></div>
    </header>
    <p className="solution-description">{solution.description}</p>
    <div className="solution-sections">
      {sections.map(([key,label])=>solution[key].length>0 && <section key={key} className={key==="implementation_steps" ? "solution-implementation" : undefined}>
        <h4>{tr(label)}</h4>
        {key==="workflow" || key==="implementation_steps"
          ? <ol className="solution-sequence">{solution[key].map((item,i)=><li key={i}>{item}</li>)}</ol>
          : <ul>{solution[key].map((item,i)=><li key={i}>{item}</li>)}</ul>}
      </section>)}
    </div>
    <footer className="solution-action">
      <p className="status-note">{tr("هذا تصور أولي للحل، يراجعه فريقنا معك قبل تحديد النطاق والسعر والموعد.")}</p>
      <button type="button" disabled={busy} onClick={onProceed}>{tr("أرسل هذا الحل للتنفيذ")}<Icon name="arrow" /></button>
      <small>{tr("تراجع الحل وبيانات التواصل في الخطوة التالية قبل تأكيد الإرسال.")}</small>
    </footer>
  </article>;
}
