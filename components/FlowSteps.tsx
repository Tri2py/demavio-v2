"use client";
import { useTranslation } from "./Preferences";
import { Icon } from "./Icon";
export function FlowSteps({ step }: { step: 0 | 1 | 2 }) {
  const tr = useTranslation();
  return <ol className="flow-steps" aria-label={tr("مراحل طلب التواصل")}>
    {["تجهيز الطلب", "المراجعة والموافقة", step === 2 ? "تم الحفظ" : "حفظ الطلب"].map((label, index) =>
      <li key={label} aria-current={step === index ? "step" : undefined} data-complete={step > index}>
        <span className="flow-step-number" aria-hidden="true">{step > index ? <Icon name="check" /> : index + 1}</span>
        <span>{tr(label)}</span>
      </li>)}
  </ol>;
}
