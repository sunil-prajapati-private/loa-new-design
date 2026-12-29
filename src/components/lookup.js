import { amountFor, money } from "../domain.js";

// Each row keeps its original object so the form's catalog, rank and price rules
// still operate on the same data after the user selects a search result.
function clinicalRow(kind, item, doctorId) {
  if (kind === "doctor") {
    const [, first, last] = item.name.split(" ");
    return { first, last, name: item.name, code: item.id.toUpperCase(), extra: item.specialty, item };
  }
  if (kind === "diagnosis") return { description: item.label, code: item.code, item };
  const price =
    item.pricing === "pac"
      ? "Price As Charged"
      : item.pricing === "conflict"
        ? "Pricing conflict"
        : money(amountFor({ code: item.code, doctorId, quantity: "1" }));
  return { description: item.name, code: item.code, extra: price, item };
}

export function filterPage(rows, fields, page, size = 3) {
  const terms = Object.entries(fields)
    .map(([key, text]) => [key, text.trim().toLowerCase()])
    .filter(([, text]) => text);
  const matches = rows.filter((row) =>
    terms.every(([key, text]) => {
      const value = row[key].toLowerCase();
      if (key === "code" || key === "card") return value === text;
      return key === "description" ? value.includes(text) : value.startsWith(text);
    }),
  );
  return { items: matches.slice(page * size, (page + 1) * size), more: matches.length > (page + 1) * size };
}

export function clinicalPage(kind, options, fields, page, doctorId) {
  return filterPage(
    options.map((item) => clinicalRow(kind, item, doctorId)),
    fields,
    page,
  );
}
