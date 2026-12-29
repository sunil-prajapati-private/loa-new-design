import dayjs from "dayjs";

export const formatDate = (iso) => (iso ? dayjs(iso).format("DD MMM YYYY") : "—");
export const CLAIM_STATUSES = ["ALL", "SUBMITTED", "APPROVED", "REJECTED"];
export const LOA_STATUS_TABS = Object.freeze([
  { value: "ALL", label: "All" },
  { value: "PENDING", label: "Pending" },
  { value: "FINALIZED_APPROVED", label: "Finalized-Approved" },
  { value: "FINALIZED_DISAPPROVED", label: "Finalized-Disapproved" },
  { value: "CANCELLED", label: "Cancelled" },
]);
export const LOA_TYPE_OPTIONS = Object.freeze([
  { value: "OPCON", label: "Outpatient Consultation" },
  { value: "OLP", label: "Outpatient Lab/Procedure" },
  { value: "EMERG", label: "Emergency" },
  { value: "DENT", label: "Dental" },
  { value: "IP", label: "Inpatient" },
]);
export const getLoaTypeLabel = (code) => LOA_TYPE_OPTIONS.find(({ value }) => value === code)?.label || code || "—";
export const formatLoaTat = (seconds) => {
  if (!Number.isFinite(seconds) || seconds < 0) return "";
  const total = Math.floor(seconds);
  const hours = Math.floor(total / 3600);
  const minutes = Math.floor(total / 60) % 60;
  const remainder = total % 60;
  const hourPrefix = hours > 0 ? `${hours} ${hours === 1 ? "hr" : "hrs"}, ` : "";
  return `${hourPrefix}${minutes} ${minutes === 1 ? "min" : "mins"}, ${remainder} ${remainder === 1 ? "sec" : "secs"}`;
};
export const LOA_EXPORT_FORMATS = Object.freeze([
  { value: "csv", label: "CSV" },
  { value: "xls", label: "XLS" },
  { value: "xlsx", label: "XLSX" },
]);
