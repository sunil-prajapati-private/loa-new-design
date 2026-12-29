import { useId, useState } from "react";
import {
  Alert,
  Box,
  Button,
  Dialog,
  DialogActions,
  DialogContent,
  DialogTitle,
  IconButton,
  InputAdornment,
  MenuItem,
  Table,
  TableBody,
  TableCell,
  TableContainer,
  TableHead,
  TableRow,
  TextField,
  Typography,
} from "@mui/material";
import { Close, Search } from "@mui/icons-material";
import { listingTableHeadSx } from "../listing/listingTableStyles.js";
import { clinicalPage } from "./lookup.js";

const titles = {
  doctor: "Doctor",
  member: "Member name",
  hospital: "Hospital",
  procedure: "Description",
  diagnosis: "Description",
};

function SearchDialog({ kind, title, options, doctorId, load, action, onSelect, close }) {
  const titleId = useId();
  const [mode, setMode] = useState("name");
  const [fields, setFields] = useState({});
  const [result, setResult] = useState(null);
  const [error, setError] = useState("");
  const reference = kind === "procedure" || kind === "diagnosis";
  const member = kind === "member";
  const doctor = kind === "doctor";
  const codeLabel = member ? "Card number" : reference ? "Code" : "Provider code";
  const extra = doctor ? (load ? "Affiliation" : "Specialty") : kind === "procedure" ? "Unit price" : "";
  const labels =
    mode === "exact"
      ? { [member ? "card" : "code"]: codeLabel }
      : reference
        ? { description: "Description" }
        : kind === "hospital"
          ? { name: "Hospital name" }
          : { last: "Last name", first: "First name" };

  function edit(next) {
    setFields(next);
    setResult(null);
    setError("");
  }
  function query(page) {
    const terms = Object.values(fields)
      .map((value) => value.trim())
      .filter(Boolean);
    if (mode === "exact") {
      if (member && !/^\d{6}$/.test(terms[0])) return setError("Enter the complete six-digit card number.");
      if (!terms.length) return setError("Enter a complete code.");
    } else if (!(doctor && !terms.length) && !terms.some((term) => term.length >= 3)) {
      return setError(reference ? "Enter at least 3 characters." : "Enter at least 3 characters in one name field.");
    }
    const data = load ? load(fields, page) : clinicalPage(kind, options, fields, page, doctorId);
    setResult({ ...data, page });
  }

  return (
    <Dialog
      open
      fullWidth
      maxWidth="md"
      onClose={close}
      aria-labelledby={titleId}
      sx={{ "& .MuiDialog-paper": { m: { xs: 1, sm: 4 }, width: { xs: "calc(100% - 16px)", sm: "100%" } } }}
    >
      <DialogTitle
        id={titleId}
        sx={{
          color: "primary.main",
          fontWeight: 600,
          display: "flex",
          justifyContent: "space-between",
          alignItems: "center",
        }}
      >
        {title || "Find " + kind}
        <IconButton onClick={close} aria-label="Close">
          <Close />
        </IconButton>
      </DialogTitle>
      <DialogContent dividers sx={{ px: { xs: 1.5, sm: 3 } }}>
        <Box
          component="form"
          onSubmit={(e) => {
            e.preventDefault();
            e.stopPropagation();
            query(0);
          }}
          sx={{ display: "flex", alignItems: "end", gap: 1.5, flexWrap: "wrap", py: 1 }}
        >
          <TextField
            select
            size="small"
            label="Search by"
            value={mode}
            onChange={(e) => {
              setMode(e.target.value);
              edit({});
            }}
            sx={{ minWidth: 152, flex: { xs: "1 1 100%", sm: "0 0 auto" } }}
          >
            <MenuItem value="name">{reference ? "Description" : "Name"}</MenuItem>
            <MenuItem value="exact">{codeLabel}</MenuItem>
          </TextField>
          {Object.entries(labels).map(([key, label], index) => (
            <TextField
              autoFocus={!index}
              key={key}
              size="small"
              label={label}
              placeholder={doctor && mode === "name" ? "Optional" : undefined}
              value={fields[key] || ""}
              inputProps={{ maxLength: 100 }}
              onChange={(e) => edit({ ...fields, [key]: e.target.value })}
              sx={{ flex: "1 1 160px" }}
            />
          ))}
          <Button type="submit" variant="contained" sx={{ height: 40, width: { xs: "100%", sm: "auto" } }}>
            Search
          </Button>
        </Box>
        {error && <Alert severity="warning">{error}</Alert>}
        {result && (
          <>
            <TableContainer sx={{ mt: 2 }}>
              <Table size="small" aria-label={kind + " results"} className="lookup-results">
                <TableHead sx={listingTableHeadSx}>
                  <TableRow>
                    <TableCell>{titles[kind]}</TableCell>
                    <TableCell>{codeLabel}</TableCell>
                    {extra && <TableCell>{extra}</TableCell>}
                    <TableCell align="right">Action</TableCell>
                  </TableRow>
                </TableHead>
                <TableBody>
                  {result.items.map((row) => (
                    <TableRow hover key={row.code}>
                      <TableCell>
                        {reference ? row.description : row.name}
                        <Box
                          component="span"
                          sx={{ display: { xs: "block", sm: "none" }, color: "text.secondary", fontSize: 12, mt: 0.5 }}
                        >
                          {member ? "•••• " + row.card.slice(-4) : row.code}
                          {extra ? " · " + row.extra : ""}
                        </Box>
                      </TableCell>
                      <TableCell>{member ? "•••• " + row.card.slice(-4) : row.code}</TableCell>
                      {extra && <TableCell>{row.extra}</TableCell>}
                      <TableCell align="right" sx={{ position: "sticky", right: 0, bgcolor: "white", px: 1 }}>
                        <Button size="small" onClick={() => onSelect(row.item ?? row)}>
                          {action}
                        </Button>
                      </TableCell>
                    </TableRow>
                  ))}
                  {!result.items.length && (
                    <TableRow>
                      <TableCell colSpan={extra ? 4 : 3}>
                        No matching{" "}
                        {doctor && load ? "affiliated doctors" : kind === "diagnosis" ? "diagnoses" : kind + "s"}.
                      </TableCell>
                    </TableRow>
                  )}
                </TableBody>
              </Table>
            </TableContainer>
            {(result.page > 0 || result.more) && (
              <Box sx={{ display: "flex", alignItems: "center", gap: 1, justifyContent: "flex-end", mt: 2 }}>
                <Button disabled={!result.page} onClick={() => query(result.page - 1)}>
                  Previous
                </Button>
                <Typography variant="body2">Page {result.page + 1}</Typography>
                <Button disabled={!result.more} onClick={() => query(result.page + 1)}>
                  Next
                </Button>
              </Box>
            )}
          </>
        )}
      </DialogContent>
      <DialogActions>
        <Button onClick={close}>Cancel</Button>
      </DialogActions>
    </Dialog>
  );
}

export default function LookupField({
  kind,
  label,
  value,
  options,
  doctorId,
  load,
  title,
  action = "Select",
  onSelect,
  onClear,
  disabled,
  ...props
}) {
  const [open, setOpen] = useState(false);
  const show = () => {
    if (!disabled) setOpen(true);
  };
  const display = value && kind === "procedure" ? value.code + " · " + value.name : value?.name || "";
  return (
    <>
      <TextField
        size="small"
        fullWidth
        label={label}
        disabled={disabled}
        {...props}
        value={display}
        inputProps={{
          readOnly: true,
          "aria-haspopup": "dialog",
          "aria-label": label || props.placeholder,
          onClick: show,
          onKeyDown: (e) => {
            if (["Enter", " "].includes(e.key)) {
              e.preventDefault();
              show();
            }
          },
          style: { cursor: disabled ? "default" : "pointer" },
        }}
        InputProps={{
          endAdornment: (
            <InputAdornment position="end">
              {value && onClear && (
                <IconButton size="small" aria-label={"Clear " + kind} disabled={disabled} onClick={onClear}>
                  <Close fontSize="small" />
                </IconButton>
              )}
              <IconButton size="small" edge="end" aria-label={"Find " + kind} disabled={disabled} onClick={show}>
                <Search fontSize="small" />
              </IconButton>
            </InputAdornment>
          ),
        }}
      />
      {open && (
        <SearchDialog
          {...{ kind, title, options, doctorId, load, action }}
          close={() => setOpen(false)}
          onSelect={(item) => {
            setOpen(false);
            onSelect(item);
          }}
        />
      )}
    </>
  );
}
