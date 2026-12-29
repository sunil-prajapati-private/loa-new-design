import { useState } from "react";
import {
  Alert,
  Box,
  Button,
  Dialog,
  DialogActions,
  DialogContent,
  DialogTitle,
  IconButton,
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableRow,
  TextField,
  Tooltip,
  Typography,
} from "@mui/material";
import {
  AttachFile,
  DeleteOutlineOutlined,
  DescriptionOutlined,
  Download,
  Link,
  NoteAddOutlined,
  VisibilityOutlined,
} from "@mui/icons-material";
import { cancelRecord, createClaim } from "./records.js";
import { formatDate, getLoaTypeLabel } from "./format.js";

function Action({ title, label, onClick, icon: Icon }) {
  return (
    <Tooltip title={title}>
      <IconButton size="small" color="primary" aria-label={label} onClick={onClick}>
        <Icon fontSize="small" />
      </IconButton>
    </Tooltip>
  );
}

export function Actions({ row, physician, onAction }) {
  const show = (kind) => () => onAction({ kind, code: row.code });
  if (!row.loa) {
    return (
      <Action
        title="Supporting documents"
        label={`Documents for claim ${row.code}`}
        icon={AttachFile}
        onClick={show("documents")}
      />
    );
  }
  const finalized = row.status === "Finalized";
  const addable = finalized && row.available;
  const canCancel = !physician && (row.status === "Pending" || addable);
  return (
    <>
      <Action title="View LOA" label={`View LOA ${row.code}`} icon={VisibilityOutlined} onClick={show("view")} />
      <Action
        title="Supporting documents"
        label={`Documents for LOA ${row.code}`}
        icon={DescriptionOutlined}
        onClick={show("documents")}
      />
      {canCancel && (
        <Action
          title="Cancel LOA"
          label={`Cancel LOA ${row.code}`}
          icon={DeleteOutlineOutlined}
          onClick={show("cancel")}
        />
      )}
      {addable ? (
        <Action title="Add claim" label={`Add claim for ${row.code}`} icon={NoteAddOutlined} onClick={show("claim")} />
      ) : (
        finalized && (
          <Action title="Linked claims" label={`Linked claims for ${row.code}`} icon={Link} onClick={show("linked")} />
        )
      )}
    </>
  );
}

function ServiceRecord({ record, supporting }) {
  const [downloading, setDownloading] = useState(false);
  const [error, setError] = useState("");
  const { row, lines } = record;
  const title = supporting ? "Service record" : "Letter of Authorization";
  const paragraphs = [
    `${row.code}   /   ${row.memberName}`,
    `${getLoaTypeLabel(row.type)}   /   ${row.status}`,
    ...lines.map((line) => {
      const dates = line.from === line.to ? formatDate(line.from) : `${formatDate(line.from)} – ${formatDate(line.to)}`;
      return [`${line.line}. ${line.service}`, line.doctorName, line.hospitalName, dates, line.outcome].join("  ·  ");
    }),
  ];

  async function download() {
    setDownloading(true);
    setError("");
    try {
      const { jsPDF } = await import("jspdf");
      const pdf = new jsPDF();
      pdf.setTextColor("#0053CC").setFontSize(19).text(title, 18, 25);
      pdf
        .setTextColor("#374151")
        .setFontSize(11)
        .text(pdf.splitTextToSize(paragraphs.join("\n\n"), 170), 18, 40);
      pdf
        .setTextColor("#687080")
        .setFontSize(10)
        .text("SAMPLE  /  Fictional record  /  Not valid for treatment or payment", 18, 277);
      pdf.save(row.code + (supporting ? "-services.pdf" : ".pdf"));
    } catch {
      setError("Could not prepare the PDF. Please try again.");
    } finally {
      setDownloading(false);
    }
  }

  return (
    <>
      <Box sx={{ border: "1px solid #d6dfef", borderRadius: 1, p: 2 }}>
        <Typography color="primary" fontWeight={600}>
          {title}
        </Typography>
        {paragraphs.map((text) => (
          <Typography key={text} variant="body2" sx={{ mt: 1 }}>
            {text}
          </Typography>
        ))}
      </Box>
      <Button startIcon={<Download />} disabled={downloading} onClick={download} sx={{ mt: 1 }}>
        Download PDF
      </Button>
      {error && <Alert severity="error">{error}</Alert>}
    </>
  );
}

function LinkedClaims({ items, navigate }) {
  if (!items.length) return <Typography>No linked claims available for this account.</Typography>;
  return (
    <Table size="small" aria-label="Linked claims">
      <TableHead>
        <TableRow>
          <TableCell>Claim Code</TableCell>
          <TableCell>Claim Status</TableCell>
        </TableRow>
      </TableHead>
      <TableBody>
        {items.map((claim) => (
          <TableRow key={claim.code}>
            <TableCell>
              <Button aria-label={`Open claim ${claim.code}`} onClick={() => navigate(claim.code)}>
                {claim.code}
              </Button>
            </TableCell>
            <TableCell>{claim.label}</TableCell>
          </TableRow>
        ))}
      </TableBody>
    </Table>
  );
}

function CancelLoa({ row, close, error, onConfirm }) {
  const [confirming, setConfirming] = useState(false);
  return (
    <Dialog open fullWidth maxWidth="sm" onClose={close} aria-labelledby="cancel-title">
      <DialogTitle id="cancel-title">
        {confirming ? "Confirm Cancellation" : `Cancel ${getLoaTypeLabel(row.type)} LOA ${row.code}?`}
      </DialogTitle>
      <DialogContent>
        {error && (
          <Alert severity="error" sx={{ mb: 2 }}>
            {error}
          </Alert>
        )}
        {confirming ? (
          <Typography>LOA {row.code} will be cancelled for this demo session. Do you want to proceed?</Typography>
        ) : (
          <TextField
            fullWidth
            disabled
            size="small"
            label="Reason for Cancelling"
            value="Availment did not push through"
          />
        )}
      </DialogContent>
      <DialogActions sx={{ p: 2 }}>
        <Button variant="outlined" onClick={close}>
          {confirming ? "No, keep LOA" : "Close"}
        </Button>
        <Button variant="contained" color="error" onClick={confirming ? onConfirm : () => setConfirming(true)}>
          {confirming ? "Yes, Cancel LOA" : "Cancel LOA"}
        </Button>
      </DialogActions>
    </Dialog>
  );
}

const titles = {
  view: "View LOA",
  linked: "Linked claims",
  claim: "Add a Claim",
  cancel: "Cancel LOA",
  documents: "Supporting documents",
};

export function ActionDialog({ action, physician, organization, close, changed, navigate }) {
  const { kind, code, record } = action;
  const [error, setError] = useState("");
  function done(result) {
    if (result.error) setError(result.error);
    else changed(kind, result.code);
  }

  if (kind === "cancel" && record.row) {
    return (
      <CancelLoa
        row={record.row}
        error={error}
        close={close}
        onConfirm={() => done(cancelRecord(code, physician, organization, "LOA_CANCEL_AVAIL_NOT_PUSHED"))}
      />
    );
  }
  return (
    <Dialog open fullWidth maxWidth="md" onClose={close} aria-labelledby="action-title">
      <DialogTitle id="action-title" sx={{ color: "primary.main" }}>
        {titles[kind]} · {code}
      </DialogTitle>
      <DialogContent dividers>
        {(error || record.error) && <Alert severity="warning">{error || record.error}</Alert>}
        {record.row && <ServiceRecord record={record} supporting={kind === "documents"} />}
        {kind === "linked" && <LinkedClaims items={record} navigate={navigate} />}
      </DialogContent>
      <DialogActions>
        <Button onClick={close}>Close</Button>
        {kind === "claim" && record.row && (
          <Button variant="contained" onClick={() => done(createClaim(code, physician, organization))}>
            Create claim
          </Button>
        )}
      </DialogActions>
    </Dialog>
  );
}
