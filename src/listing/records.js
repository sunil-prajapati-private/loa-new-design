import { filterPage } from "../components/lookup.js";
import { formatDate } from "./format.js";

// All examples are fabricated. The handlers below stand in for separate API reads.
const members = [
  ["M01", "Mia", "Santos", "880142"],
  ["M02", "Marco", "Santos", "880357"],
  ["M03", "Mia", "Santos", "880629"],
  ["M04", "Lara", "Santos", "880702"],
  ["M05", "Noah", "Reyes", "880931"],
  ["M06", "Ana", "Garcia", "880834"],
].map(([code, first, last, card]) => ({ code, first, last, card, name: first + " " + last }));
const doctors = [
  ["D01", "Lea", "Cruz"],
  ["D02", "Jose", "Lim"],
  ["D03", "Paula", "Ong"],
  ["D04", "Ria", "Cruz"],
  ["D05", "Luis", "Cruz"],
  ["D06", "Jorge", "Lim"],
].map(([code, first, last]) => ({ code, first, last, name: "Dr. " + first + " " + last }));
const hospitals = [
  { code: "H01", name: "Westfield Hospital" },
  { code: "H02", name: "North Park Clinic" },
];
// Synthetic, independently maintained affiliation + rendering periods.
// No claim scan supplies the picker. Account context is fixed by the selected actor.
const affiliations = [
  ["D01", "H01"],
  ["D02", "H01"],
  ["D03", "H01", "2026-12-17"],
  ["D04", "H01"],
  ["D05", "H02"],
  ["D06", "H01"],
  ["D01", "H02"],
  ["D02", "H02"],
].map(([doctor, hospital, end]) => ({ doctor, hospital, start: "2025-01-01", end }));
const actorCode = (physician) => (physician ? "D01" : "H01");
const asOf = "2026-12-22";
function hospitalDoctors(physician) {
  if (physician) return [];
  return doctors
    .flatMap((d) => {
      const match = affiliations.find(
        (a) => a.hospital === actorCode(physician) && a.doctor === d.code && a.start <= asOf,
      );
      return match ? [{ ...d, extra: match.end ? "Until " + formatDate(match.end) : "Active" }] : [];
    })
    .sort((a, b) => a.last.localeCompare(b.last) || a.first.localeCompare(b.first) || a.code.localeCompare(b.code));
}
export const requests = [];
if (typeof window !== "undefined") window.listingRequests = requests;
const pageOf = (rows, page, size) => ({
  items: rows.slice(page * size, (page + 1) * size),
  more: rows.length > (page + 1) * size,
});
export function directory(kind, fields, page, physician) {
  const data = kind === "doctor" ? hospitalDoctors(physician) : kind === "member" ? members : hospitals;
  const keys = Object.keys(fields).filter((key) => fields[key].trim());
  requests.push({ operation: kind, scope: actorCode(physician), fields: keys, page });
  return filterPage(data, fields, page);
}

const date = (day) => "2026-12-" + String(day).padStart(2, "0");
const headers = [],
  details = {};
function add(loa, code, member, type, day, status, services, hospital = "H01", link = "") {
  const person = members.find((m) => m.code === member);
  const facility = hospitals.find((h) => h.code === hospital);
  // The parent has its own processing state. No doctor, date of service or
  // approval decision is inferred from the first service.
  headers.push({
    loa,
    code,
    type,
    member,
    memberName: person.name,
    cardEnding: person.card.slice(-4),
    updated: date(day),
    created: date(day - 3),
    status,
    requester: "Admissions",
    submitted: date(day - 1),
  });
  details[code] = services.map(([service, doctor, from, outcome, to = from], i) => ({
    line: i + 1,
    service,
    doctor,
    hospital,
    member,
    receiver: loa ? null : code === "CL-2042" && i === 1 ? "D01" : hospital,
    doctorName: doctors.find((d) => d.code === doctor).name,
    hospitalName: facility.name,
    from: date(from),
    to: date(to),
    outcome,
    link,
  }));
}
const mixed = [
  ["Consultation", "D01", 19, "Approved"],
  ["Ultrasound", "D02", 20, "Approved"],
  ["Follow-up", "D01", 21, "Denied"],
];
add(true, "OP_CL-1042", "M01", "OPCON", 22, "Finalized", mixed);
add(true, "IP-1038", "M01", "IP", 20, "Pending", [["Room and board", "D01", 18, "Pending", 20]]);
add(true, "DE-1021", "M01", "DENT", 17, "Finalized", [["Dental exam", "D03", 16, "Approved"]]);
add(
  false,
  "CL-2042",
  "M01",
  "OPCON",
  22,
  "Finalized",
  [mixed[0], mixed[1], ["Consultation review", "D01", 21, "Denied"]],
  "H01",
  "OP_CL-1042",
);
add(false, "CL-2021", "M01", "DENT", 20, "Submitted", [["Dental exam", "D03", 16, "Submitted"]], "H01", "DE-1021");
add(true, "EM-1060", "M05", "EMERG", 22, "Finalized", [["Emergency care", "D01", 21, "Approved"]]);
// A fixture hint controls which actions to offer. Each action rechecks eligibility.
headers.at(-1).available = true;
for (let i = 0; i < 13; i++) {
  const day = 21 - (i % 8),
    member = members[1 + (i % 5)].code,
    hospital = i % 4 === 3 ? "H02" : "H01";
  const type = i % 2 ? "OLP" : "EMERG",
    code = (i % 2 ? "OP_LAB-" : "EM-") + (1020 - i);
  const outcome = i % 3 === 1 ? "Denied" : "Approved";
  const service = [i % 2 ? "Laboratory test" : "Emergency care", i % 3 === 2 ? "D02" : "D01", day - 1, outcome];
  const cancelled = i % 5 === 0;
  add(
    true,
    code,
    member,
    type,
    day,
    cancelled ? "Cancelled" : "Finalized",
    [[...service.slice(0, 3), cancelled ? "Cancelled" : outcome]],
    hospital,
  );
  if (!cancelled) add(false, "CL-" + (2010 - i), member, type, day, "Finalized", [service], hospital, code);
}
const visible = (code, physician, organization) =>
  details[code].filter((l) => {
    if (organization && l.hospital !== organization) return false;
    if (l.receiver) return l.receiver === (physician ? "D01" : "H01");
    return physician ? l.doctor === "D01" : l.hospital === "H01";
  });
// The simulated summary uses only permitted lines for decisions, independently
// of which matching line qualified the record for this page.
function summary(row, physician, organization) {
  const lines = visible(row.code, physician, organization);
  const states = new Set(lines.map((l) => l.outcome));
  let label = row.status;
  if (row.status === "Finalized") {
    if (row.loa) {
      if (lines.length === details[row.code].length && states.size === 1)
        label = states.has("Approved") ? "Finalized-Approved" : "Finalized-Disapproved";
    } else label = states.has("Approved") ? (states.has("Denied") ? "Partially Approved" : "Approved") : "Rejected";
  }
  return { ...row, label };
}
export function search(loa, physician, f, page, size, sort) {
  requests.push({ operation: loa ? "LOA" : "Claim", scope: actorCode(physician), page, size, status: f.status });
  if (!physician && f.provider && !hospitalDoctors(false).some((d) => d.code === f.provider.code))
    return { items: [], more: false };
  const code = f.code.trim().toLowerCase();
  const loaCode = f.loaCode.trim().toLowerCase();
  const rows = headers.filter((row) => {
    if (
      row.loa !== loa ||
      (code && !row.code.toLowerCase().includes(code)) ||
      (f.type && f.type !== row.type) ||
      (f.updatedFrom && row.updated < f.updatedFrom) ||
      (f.updatedTo && row.updated > f.updatedTo)
    )
      return false;
    const desired = {
      FINALIZED_APPROVED: "Approved",
      FINALIZED_DISAPPROVED: "Denied",
      APPROVED: "Approved",
      REJECTED: "Denied",
    }[f.status];
    if (f.status !== "ALL" && (desired ? row.status !== "Finalized" : row.status.toUpperCase() !== f.status))
      return false;
    return visible(row.code, physician, f.organization).some(
      (l) =>
        (!f.member || l.member === f.member.code) &&
        (!loaCode || l.link.toLowerCase().includes(loaCode)) &&
        (!desired || l.outcome === desired) &&
        (!f.provider || l[physician ? "hospital" : "doctor"] === f.provider.code) &&
        (!f.from || l.from >= f.from) &&
        (!f.to || l.from <= f.to),
    );
  });
  rows.sort((a, b) =>
    sort ? sort * a.code.localeCompare(b.code) : b.updated.localeCompare(a.updated) || b.code.localeCompare(a.code),
  );
  const result = pageOf(rows, page, size);
  return { ...result, items: result.items.map((row) => summary(row, physician, f.organization)) };
}
export function expand(code, physician, organization) {
  requests.push({ operation: "lines", code });
  const items = visible(code, physician, organization);
  const row = headers.find((r) => r.code === code);
  if (!row.loa || !items.length) return { items };
  // Fictional ENTRY and FINALIZED timestamps. Keep the demo clock fixed.
  const entry = row.created + "T09:05:00";
  const decision = row.status === "Finalized" ? row.created + "T09:47:00" : null;
  const end = decision || (row.status === "Pending" ? asOf + "T12:00:00" : null);
  return {
    items,
    decision,
    tat: end ? (Date.parse(end) - Date.parse(entry)) / 1000 : null,
    messages: items.some((l) => l.outcome === "Denied")
      ? "Review the denied service below."
      : row.status === "Cancelled"
        ? "LOA cancelled."
        : "",
  };
}

// Action checks run on user intent. All changes last only until the tab reloads.
function accessible(code, physician, organization) {
  const row = headers.find((r) => r.code === code);
  return row && visible(code, physician, organization).length ? row : null;
}
const hasClaim = (code) => headers.some((r) => !r.loa && details[r.code].some((l) => l.link === code));
const approved = (row) => row.status === "Finalized" && details[row.code].every((l) => l.outcome === "Approved");
export function actionRecord(operation, code, physician, organization) {
  const row = accessible(code, physician, organization);
  requests.push({ operation, code });
  if (!row) return { error: "This record is unavailable." };
  const lines = visible(code, physician, organization);
  if (operation === "claim" && (!row.loa || !approved(row) || hasClaim(code) || lines.length !== details[code].length))
    return { error: "This LOA is unavailable for claim creation." };
  if (
    operation === "cancel" &&
    (!row.loa || physician || hasClaim(code) || !(row.status === "Pending" || approved(row)))
  )
    return { error: "This LOA cannot be cancelled." };
  return { row, lines };
}
export function cancelRecord(code, physician, organization, reason) {
  const check = actionRecord("cancel", code, physician, organization);
  if (check.error || reason !== "LOA_CANCEL_AVAIL_NOT_PUSHED") return { error: "Cancellation is unavailable." };
  check.row.status = "Cancelled";
  check.row.updated = asOf;
  details[code].forEach((l) => (l.outcome = "Cancelled"));
  return { code };
}
let next = 3000;
export function createClaim(code, physician, organization) {
  const check = actionRecord("claim", code, physician, organization);
  if (check.error) return check;
  const reference = "CL-" + ++next;
  const { row, lines } = check;
  add(
    false,
    reference,
    row.member,
    row.type,
    22,
    "Submitted",
    lines.map((l) => [l.service, l.doctor, +l.from.slice(-2), "Submitted", +l.to.slice(-2)]),
    lines[0].hospital,
    code,
  );
  row.available = false;
  const claim = headers.at(-1);
  claim.created = claim.submitted = asOf;
  for (const line of details[reference]) line.receiver = actorCode(physician);
  requests.push({ operation: "create claim", code: reference });
  return { code: reference };
}
export function linkedClaims(code, physician, organization) {
  requests.push({ operation: "linked claims", code });
  if (!accessible(code, physician, organization)?.loa) return [];
  return headers
    .filter((r) => !r.loa && visible(r.code, physician, organization).some((l) => l.link === code))
    .map((r) => summary(r, physician, organization));
}
