type Row = Record<string, any>;
export function targetState(g: Row) {
  const root = "/customer/targets/" + g.id,
    chat = "/customer/consultations/" + g.case_id,
    ask = "/customer/consultations/new?goal=" + g.id;
  const state = (rank: number, label: string, href = root) => ({
    rank,
    label,
    href,
    detail: g.title,
  });
  if (g.meeting === "Proposed")
    return state(0, "Respond to Stella’s proposed time", chat);
  if (
    g.case_id &&
    !g.can_request &&
    g.fee_ugx &&
    g.payment !== "Confirmed" &&
    g.payment !== "Submitted"
  )
    return state(
      1,
      g.payment === "Rejected" ? "Review payment" : "Pay for consultation",
      chat,
    );
  if (g.meeting === "Confirmed") return state(2, "View your appointment", chat);
  if (g.completed_at) return state(10, "Target achieved");
  if (g.follow_due)
    return state(
      3,
      g.can_request ? "Request a follow-up" : "Follow up with Stella",
      g.can_request ? ask : chat,
    );
  if (canBook(g))
    return state(
      4,
      g.meeting ? "Choose another time" : "Choose a time with Stella",
      root + "#booking",
    );
  if (g.blocked || g.overdue)
    return state(
      5,
      g.blocked ? "Review what’s holding you back" : "Review overdue steps",
    );
  if (Date.now() - new Date(g.last_activity).getTime() >= 604800000)
    return state(6, "Check in on your target", root + "#checkin");
  if (g.reported_at) return state(7, "Review Stella’s plan");
  if (g.case_id && !g.can_request)
    return state(
      8,
      g.payment === "Submitted" ? "Payment under review" : "View consultation",
      chat,
    );
  return state(9, "Open target");
}
export function canBook(g: Row) {
  return (
    !!g.case_id &&
    !g.completed_at &&
    !g.can_request &&
    (!g.meeting || g.meeting === "Reschedule requested") &&
    g.preferred_format !== "Written guidance" &&
    (!g.fee_ugx || g.payment === "Confirmed")
  );
}
export function group(g: Row) {
  if (g.share_progress && g.completed_at) return "Achieved";
  if (g.follow_due) return "Follow-up due";
  if (
    g.status === "Submitted" ||
    g.meeting === "Reschedule requested" ||
    (g.meeting === "Completed" && !g.reported_at)
  )
    return "Needs review";
  if (!g.share_progress) return "Consultation only";
  if (g.blocked || g.overdue) return "Behind";
  if (Date.now() - new Date(g.last_activity).getTime() >= 604800000)
    return "Check-in due";
  return g.reviewed ? "On track" : "Awaiting check-in";
}
