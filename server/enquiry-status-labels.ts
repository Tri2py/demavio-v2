export const enquiryStatusLabels: Record<string, string> = {
  new: "جديد",
  review: "قيد المراجعة",
  contacted: "تم التواصل",
  awaiting: "بانتظار العميل",
  offered: "عرض مقدم",
  agreed: "متفق عليه",
  progress: "قيد التنفيذ",
  completed: "مكتمل",
  closed: "مغلق",
};
export const enquiryTransitions: Record<string, string[]> = {
  new: ["review", "closed"],
  review: ["contacted", "awaiting", "closed"],
  contacted: ["awaiting", "offered", "closed"],
  awaiting: ["contacted", "offered", "closed"],
  offered: ["awaiting", "agreed", "closed"],
  agreed: ["progress", "closed"],
  progress: ["completed", "awaiting", "closed"],
  completed: ["closed"],
  closed: [],
};
