import { Fragment, useState } from "react";
import {
  Box,
  Button,
  TextField,
  Select,
  MenuItem,
  Tabs,
  Tab,
  Chip,
  Typography,
  Alert,
  IconButton,
  Tooltip,
  TableContainer,
  Table,
  TableHead,
  TableRow,
  TableBody,
  TableCell,
  TableSortLabel,
  Menu,
  Checkbox,
  ListItemText,
  ListItemIcon,
  Divider,
  ListSubheader,
} from "@mui/material";
import { ExpandMore, Refresh, ViewColumnOutlined } from "@mui/icons-material";
import { DatePicker, LocalizationProvider } from "@mui/x-date-pickers";
import { AdapterDayjs } from "@mui/x-date-pickers/AdapterDayjs";
import dayjs from "dayjs";
import { CLAIM_STATUSES, formatLoaTat, LOA_STATUS_TABS, LOA_TYPE_OPTIONS, getLoaTypeLabel } from "./format.js";
import ListingPagination from "./ListingPagination.jsx";
import LoaExportButton from "./LoaExportButton.jsx";
import { listingTableHeadSx } from "./listingTableStyles.js";
import ClaimDetails from "./ClaimDetails.jsx";
import { Actions, ActionDialog } from "./Actions.jsx";
import LookupField from "../components/LookupField.jsx";
import ListingHeader from "./ListingHeader.jsx";
import { search, expand, actionRecord, linkedClaims, directory } from "./records.js";

const defaults = {
  status: "ALL",
  code: "",
  loaCode: "",
  member: null,
  provider: null,
  type: "",
  updatedFrom: "2026-12-15",
  updatedTo: "2026-12-22",
  from: "",
  to: "",
};
const tabs = {
  backgroundColor: "background.paper",
  "& .MuiTabs-flexContainer": { gap: 1 },
  "& .MuiTabs-indicator": { display: "none" },
  "& .MuiTab-root": {
    minWidth: 0,
    px: { xs: 1.5, md: 2 },
    fontWeight: 400,
    fontSize: { xs: 14, md: 16 },
    color: "#4a4a4a",
  },
  "& .MuiTab-root.Mui-selected": { backgroundColor: "#0a53ca", color: "#fff" },
};
const grid = {
  display: "grid",
  alignItems: "end",
  gap: 1.5,
  mt: 2,
  mb: 2,
  "& .MuiOutlinedInput-root": { borderRadius: "6px", backgroundColor: "background.paper", fontSize: "0.95rem" },
  "& .MuiOutlinedInput-notchedOutline": { borderColor: "#d7dce3" },
};
function Columns({ groups, hidden, setHidden }) {
  const [anchor, show] = useState(null);
  return (
    <>
      <Button startIcon={<ViewColumnOutlined />} onClick={(e) => show(e.currentTarget)}>
        Columns
      </Button>
      <Menu anchorEl={anchor} open={!!anchor} onClose={() => show(null)}>
        {groups.flatMap(([label, fields]) => [
          <ListSubheader key={label}>{label}</ListSubheader>,
          ...Object.entries(fields).map(([key, name]) => (
            <MenuItem
              key={key}
              dense
              role="menuitemcheckbox"
              aria-checked={!hidden.includes(key)}
              disabled={["code", "line", "actions"].includes(key)}
              onClick={() => setHidden(hidden.includes(key) ? hidden.filter((k) => k !== key) : [...hidden, key])}
            >
              <ListItemIcon>
                <Checkbox edge="start" size="small" checked={!hidden.includes(key)} tabIndex={-1} />
              </ListItemIcon>
              <ListItemText>{name}</ListItemText>
            </MenuItem>
          )),
        ])}
        <Divider />
        <MenuItem dense disabled={!hidden.length} onClick={() => setHidden([])}>
          Show all columns
        </MenuItem>
      </Menu>
    </>
  );
}
function format(row, k) {
  if (k === "type") return getLoaTypeLabel(row.type);
  if (k === "status") return row.label;
  if (["created", "submitted", "updated"].includes(k))
    return dayjs(row[k]).format("DD MMM YYYY") + " " + { created: "09:00", submitted: "09:05", updated: "11:00" }[k];
  return ["from", "to"].includes(k) ? dayjs(row[k]).format("DD MMM YYYY") : row[k];
}
function cell(row, k) {
  const v = format(row, k);
  if (k === "memberName" && row.loa)
    return (
      <>
        {v}
        <Typography display="block" variant="caption" color="text.secondary">
          •••• {row.cardEnding}
        </Typography>
      </>
    );
  if (k === "created" || k === "submitted" || k === "updated")
    return (
      <>
        {v.slice(0, -6)}
        <Typography display="block" variant="caption" color="text.secondary">
          {v.slice(-5)}
        </Typography>
      </>
    );
  return k === "status" || k === "outcome" ? (
    <Chip
      size="small"
      label={v}
      color={
        {
          Approved: "success",
          Pending: "warning",
          Submitted: "warning",
          Denied: "error",
          Cancelled: "info",
          Finalized: "primary",
          Rejected: "error",
          "Partially Approved": "warning",
          "Finalized-Approved": "success",
          "Finalized-Disapproved": "error",
        }[v] || "default"
      }
    />
  ) : (
    v
  );
}
function RecordDetails({ row, open, onDocuments }) {
  const [full, show] = useState(false);
  if (row.loa)
    return (
      <Box sx={{ display: "flex", flexWrap: "wrap", columnGap: 4, rowGap: 1, mb: 1.5 }}>
        {Object.entries({
          "Approved/Disapproved Time": open.decision ? dayjs(open.decision).format("DD MMM YYYY HH:mm") : "—",
          TAT: formatLoaTat(open.tat) || "—",
          Messages: open.messages || "—",
        }).map(([label, value]) => (
          <Box key={label}>
            <Typography variant="caption" color="text.secondary">
              {label}
            </Typography>
            <Typography variant="body2">{value}</Typography>
          </Box>
        ))}
      </Box>
    );
  return (
    <Box sx={{ mt: 1 }}>
      <Button size="small" aria-expanded={full} onClick={() => show(!full)}>
        {full ? "Hide full claim details" : "View full claim details"}
      </Button>
      {full && <ClaimDetails row={row} lines={open.items} onDocuments={onDocuments} />}
    </Box>
  );
}
export default function Listing({ loa, physician, organization, onClaim, selection, onAdd }) {
  const [action, setAction] = useState(null),
    [notice, notify] = useState("");
  const [draft, setDraft] = useState(selection?.draft ?? { ...defaults, organization });
  const [error, warn] = useState("");
  const [result, display] = useState(selection?.result ?? null);
  const [exporting, setExporting] = useState("");
  const [hidden, setHidden] = useState([]),
    [open, setOpen] = useState(null),
    [size, setSize] = useState(loa ? 10 : 25);
  const scope = physician ? "hospital" : "doctor",
    exact = loa ? "Exact LOA code" : "Exact claim code";
  const statuses = loa
    ? LOA_STATUS_TABS
    : CLAIM_STATUSES.map((value) => ({ value, label: value[0] + value.slice(1).toLowerCase() }));
  const headers = loa
    ? {
        code: "LOA Code",
        type: "LOA Type",
        memberName: "Member Name (Patient)",
        created: "Creation Time",
        updated: "Last updated",
        status: "LOA Status",
        requester: "LOA Requester",
        actions: "Actions",
      }
    : {
        code: "Claim code",
        memberName: "Member",
        created: "Created",
        submitted: "Submitted",
        updated: "Last updated",
        status: "Status",
        actions: "Actions",
      };
  const columns = {
    line: "Line",
    service: "Service",
    doctorName: "Doctor",
    hospitalName: "Hospital",
    from: loa ? "Availment From" : "Availment from",
    to: loa ? "Availment To" : "Availment to",
    outcome: "Line status",
    ...(!loa ? { link: "LOA code" } : {}),
  };
  const visible = (obj) => Object.keys(obj).filter((k) => !hidden.includes(k)),
    top = visible(headers),
    bottom = visible(columns);
  const dates = {
    updatedFrom: "Last updated from",
    updatedTo: "Last updated to",
    from: "Availment date from",
    to: "Availment date to",
  };
  const edit = (patch) => {
    notify("");
    setDraft({ ...draft, ...patch });
    warn("");
    display(null);
    setOpen(null);
  };
  function validate(f) {
    if (organization && f.provider && f.provider.code !== organization)
      return "Select the same hospital as the account or clear the hospital filter.";
    if (Object.keys(dates).some((k) => f[k] && !dayjs(f[k]).isValid())) return "Enter a valid date.";
    if ((!f.updatedFrom || !f.updatedTo) && !f.code.trim() && !f.loaCode.trim())
      return "Enter both last updated dates or search by an exact code.";
    if (f.updatedFrom && f.updatedTo && f.updatedFrom > f.updatedTo)
      return "Last updated from must be on or before Last updated to.";
    if (f.from && f.to && f.from > f.to) return "Availment date from must be on or before Availment date to.";
    return "";
  }
  function run(f = draft, page = 0, n = size, sort = 0) {
    const problem = validate(f);
    warn(problem);
    setOpen(null);
    if (problem) {
      display(null);
      return;
    }
    display({ ...search(loa, physician, f, page, n, sort), page, sort });
  }

  // Fetch a linked claim in the click handler, never in a render or page-load effect.
  function openClaim(code) {
    const draft = { ...defaults, organization, code, updatedFrom: "", updatedTo: "" };
    onClaim({ draft, result: { ...search(false, physician, draft, 0, 25, 0), page: 0, sort: 0 } });
  }
  function openAction({ kind, code }) {
    const record =
      kind === "linked"
        ? linkedClaims(code, physician, organization)
        : actionRecord(kind, code, physician, organization);
    setAction({ kind, code, record });
  }
  function choose(key, item) {
    const next = { ...draft, [key]: item };
    setDraft(next);
    notify("");
    run(next);
  }
  async function exportRows(extension) {
    setExporting(extension);
    warn("");
    try {
      const { utils, writeFile } = await import("xlsx");
      const rows = loa ? search(loa, physician, draft, 0, Number.MAX_SAFE_INTEGER, 0).items : result.items;
      const data = rows.map((row) =>
        Object.fromEntries(top.filter((k) => k !== "actions").map((k) => [headers[k], format(row, k)])),
      );
      const book = utils.book_new();
      utils.book_append_sheet(book, utils.json_to_sheet(data), loa ? "LOAs" : "Claims");
      writeFile(book, (loa ? "LOA" : "Claims") + "." + extension);
    } catch {
      warn("Unable to export these results. Please try again.");
    } finally {
      setExporting("");
    }
  }
  const toggle = (code) => setOpen(open?.code === code ? null : { code, ...expand(code, physician, organization) });
  return (
    <LocalizationProvider dateAdapter={AdapterDayjs}>
      <Box sx={{ padding: "clamp(0.75rem, 3vw, 2.5rem)" }}>
        <ListingHeader {...{ loa, physician, onAdd }} />
        {action && (
          <ActionDialog
            {...{ action, physician, organization }}
            navigate={openClaim}
            close={() => setAction(null)}
            changed={(kind, code) => {
              setAction(null);
              if (kind === "claim") return openClaim(code);
              notify("LOA " + code + " cancelled.");
              run(draft, result.page, size, result.sort);
            }}
          />
        )}
        {notice && (
          <Alert severity="success" onClose={() => notify("")}>
            {notice}
          </Alert>
        )}
        <Tabs
          value={draft.status}
          onChange={(_, status) => edit({ status })}
          variant="scrollable"
          scrollButtons="auto"
          aria-label={loa ? "LOA status" : "Claim status"}
          sx={tabs}
        >
          {statuses.map((t) => (
            <Tab key={t.value} value={t.value} label={t.label} />
          ))}
        </Tabs>
        <Box
          component="form"
          role="search"
          sx={{
            ...grid,
            gridTemplateColumns: { xs: "minmax(0,1fr)", sm: "repeat(2,minmax(0,1fr))", lg: "repeat(4,minmax(0,1fr))" },
          }}
          onSubmit={(e) => {
            e.preventDefault();
            run();
          }}
        >
          <TextField
            size="small"
            placeholder={exact}
            inputProps={{ "aria-label": exact, maxLength: 100 }}
            value={draft.code}
            onChange={(e) => edit({ code: e.target.value })}
          />
          {!loa && (
            <TextField
              size="small"
              placeholder="Exact LOA code"
              inputProps={{ "aria-label": "Exact LOA code", maxLength: 100 }}
              value={draft.loaCode}
              onChange={(e) => edit({ loaCode: e.target.value })}
            />
          )}
          <LookupField
            kind="member"
            value={draft.member}
            placeholder="Member or card no."
            label={draft.member ? "Member •••• " + draft.member.card.slice(-4) : undefined}
            load={(fields, page) => directory("member", fields, page, physician)}
            action={loa ? "View LOAs" : "View claims"}
            onSelect={(item) => choose("member", item)}
            onClear={() => edit({ member: null })}
          />
          <LookupField
            kind={scope}
            value={draft.provider}
            placeholder={physician ? "All hospitals" : "Affiliated doctors"}
            label={draft.provider ? (physician ? "Hospital" : "Doctor") : undefined}
            title={!physician ? "Affiliated doctors · Westfield Hospital" : undefined}
            load={(fields, page) => directory(scope, fields, page, physician)}
            action={physician ? "Select" : loa ? "View LOAs" : "View claims"}
            onSelect={(item) => (physician ? edit({ provider: item }) : choose("provider", item))}
            onClear={() => edit({ provider: null })}
          />
          {loa && (
            <Select
              displayEmpty
              size="small"
              value={draft.type}
              onChange={(e) => edit({ type: e.target.value })}
              inputProps={{ "aria-label": "LOA type" }}
            >
              <MenuItem value="">All LOA types</MenuItem>
              {LOA_TYPE_OPTIONS.map((t) => (
                <MenuItem key={t.value} value={t.value}>
                  {t.label}
                </MenuItem>
              ))}
            </Select>
          )}
          {Object.entries(dates).map(([k, label]) => (
            <DatePicker
              key={k}
              label={label}
              format="DD MMM YYYY"
              referenceDate={dayjs(defaults.updatedTo)}
              value={draft[k] ? dayjs(draft[k]) : null}
              onChange={(v) => edit({ [k]: v ? v.format("YYYY-MM-DD") : "" })}
              slotProps={{ textField: { size: "small" }, field: { clearable: true } }}
            />
          ))}
          <Box sx={{ display: "flex", gap: 1, gridColumn: "1 / -1", justifyContent: "flex-end" }}>
            <Button onClick={() => edit({ ...defaults, organization })}>Reset</Button>
            <Button type="submit" variant="contained">
              Search
            </Button>
          </Box>
        </Box>
        {error && <Alert severity="warning">{error}</Alert>}
        <Box
          sx={{
            display: "flex",
            justifyContent: "flex-end",
            alignItems: "center",
            flexWrap: "wrap",
            gap: { xs: 0, sm: 1 },
            mb: 1.5,
            py: 0.5,
            "& .MuiButton-root": { fontSize: { xs: 12, sm: 14 } },
          }}
        >
          <Columns
            groups={[
              [loa ? "LOAs" : "Claims", headers],
              ["Claim lines", columns],
            ]}
            hidden={hidden}
            setHidden={setHidden}
          />
          <Button startIcon={<Refresh />} disabled={!result} onClick={() => run(draft, result.page, size, result.sort)}>
            Refresh
          </Button>
          {loa ? (
            <LoaExportButton exporting={exporting} disabled={!result?.items.length} onExport={exportRows} />
          ) : (
            <Button disabled={!!exporting || !result?.items.length} onClick={() => exportRows("xlsx")}>
              Export current page
            </Button>
          )}
        </Box>
        <TableContainer sx={{ containerType: "inline-size" }}>
          <Table size="small" className="summary-table" aria-label={loa ? "LOAs" : "Claims"}>
            <TableHead sx={listingTableHeadSx}>
              <TableRow>
                {top.map((k) => (
                  <TableCell
                    key={k}
                    sx={{
                      whiteSpace: "nowrap",
                      ...(k === "actions"
                        ? { position: { sm: "sticky" }, right: 0, zIndex: 2, textAlign: "center", width: "1%" }
                        : {}),
                    }}
                  >
                    {k === "code" && !loa ? (
                      <TableSortLabel
                        disabled={!result}
                        active={!!result?.sort}
                        direction={result?.sort === -1 ? "desc" : "asc"}
                        onClick={() => run(draft, 0, size, result.sort === 1 ? -1 : 1)}
                      >
                        {headers[k]}
                      </TableSortLabel>
                    ) : (
                      headers[k]
                    )}
                  </TableCell>
                ))}
              </TableRow>
            </TableHead>
            <TableBody>
              {!result?.items.length && (
                <TableRow>
                  <TableCell colSpan={top.length} align="center" sx={{ p: 0, color: "text.secondary" }}>
                    <Box sx={{ py: 4, width: "100cqw", position: "sticky", left: 0 }}>
                      {result ? "No matching " + (loa ? "LOAs." : "claims.") : "No search results yet."}
                    </Box>
                  </TableCell>
                </TableRow>
              )}
              {result?.items.map((row) => {
                const active = open?.code === row.code;
                return (
                  <Fragment key={row.code}>
                    <TableRow className="summary-record" hover selected={active}>
                      {top.map((k) => (
                        <TableCell
                          key={k}
                          data-label={headers[k]}
                          sx={{
                            whiteSpace: k === "type" ? "normal" : "nowrap",
                            py: 1.5,
                            ...(k === "actions"
                              ? {
                                  position: { sm: "sticky" },
                                  right: 0,
                                  zIndex: 1,
                                  textAlign: "right",
                                  px: 1,
                                  bgcolor: active ? "#e2edfc" : "white",
                                  borderLeft: "1px solid #e5e7eb",
                                }
                              : {}),
                          }}
                        >
                          {k === "actions" ? (
                            <>
                              <Actions row={row} physician={physician} onAction={openAction} />
                              <Tooltip title={active ? "Hide claim lines" : "Show claim lines"}>
                                <IconButton
                                  size="small"
                                  color="primary"
                                  aria-label={(active ? "Collapse " : "Expand ") + row.code}
                                  aria-expanded={active}
                                  aria-controls={active ? "lines-" + row.code : undefined}
                                  onClick={() => toggle(row.code)}
                                >
                                  <ExpandMore sx={{ transform: active ? "rotate(180deg)" : "none" }} />
                                </IconButton>
                              </Tooltip>
                            </>
                          ) : (
                            cell(row, k)
                          )}
                        </TableCell>
                      ))}
                    </TableRow>
                    {active && (
                      <TableRow id={"lines-" + row.code}>
                        <TableCell colSpan={top.length} sx={{ p: 0 }}>
                          <Box
                            sx={{
                              p: { xs: 1, sm: 2 },
                              bgcolor: "#f6f9ff",
                              position: "sticky",
                              left: 0,
                              width: "100cqw",
                              maxWidth: "100%",
                            }}
                          >
                            {loa && <RecordDetails row={row} open={open} />}
                            <Typography variant="subtitle2" sx={{ mb: 1, fontWeight: 600, color: "#0a53ca" }}>
                              Claim lines · {row.code}
                            </Typography>
                            <TableContainer sx={{ bgcolor: "white", border: "1px solid #dce3ef", borderRadius: 1 }}>
                              <Table size="small" aria-label={"Lines " + row.code}>
                                <TableHead>
                                  <TableRow>
                                    {bottom.map((k) => (
                                      <TableCell
                                        key={k}
                                        sx={{ color: "#0a53ca", fontWeight: 600, whiteSpace: "nowrap", py: 1 }}
                                      >
                                        {columns[k]}
                                      </TableCell>
                                    ))}
                                  </TableRow>
                                </TableHead>
                                <TableBody>
                                  {open.items.map((l) => (
                                    <TableRow key={l.line}>
                                      {bottom.map((k) => (
                                        <TableCell key={k} data-label={columns[k]} sx={{ whiteSpace: "nowrap", py: 1 }}>
                                          {cell(l, k)}
                                        </TableCell>
                                      ))}
                                    </TableRow>
                                  ))}
                                </TableBody>
                              </Table>
                            </TableContainer>
                            {!loa && (
                              <RecordDetails
                                row={row}
                                open={open}
                                onDocuments={() => openAction({ kind: "documents", code: row.code })}
                              />
                            )}
                          </Box>
                        </TableCell>
                      </TableRow>
                    )}
                  </Fragment>
                );
              })}
            </TableBody>
          </Table>
        </TableContainer>
        {result && (
          <ListingPagination
            label={loa ? "LOAs" : "Claims"}
            page={result.page}
            size={size}
            sizes={loa ? [10, 20] : [10, 25, 50]}
            hasPrevious={result.page > 0}
            hasNext={result.more}
            onPage={(p) => run(draft, p, size, result.sort)}
            onSize={(n) => {
              setSize(n);
              run(draft, 0, n, result.sort);
            }}
          >
            <Typography variant="body2">
              {result.items.length ? result.page * size + 1 + "–" + (result.page * size + result.items.length) : "0"}{" "}
              {loa ? "LOAs" : "claims"}
            </Typography>
          </ListingPagination>
        )}
      </Box>
    </LocalizationProvider>
  );
}
