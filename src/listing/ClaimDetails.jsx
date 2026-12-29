import { Box, Button, Chip, Typography } from "@mui/material";
import AttachFile from "@mui/icons-material/AttachFile";
import { formatDate } from "./format.js";

function Fields({ title, values }) {
  return (
    <Box
      component="section"
      sx={{ p: 2, bgcolor: "white", border: "1px solid", borderColor: "divider", borderRadius: 1 }}
    >
      <Typography component="h4" variant="subtitle2" sx={{ color: "primary.main", mb: 1.5 }}>
        {title}
      </Typography>
      <Box component="dl" sx={{ display: "grid", gridTemplateColumns: "repeat(2,minmax(0,1fr))", gap: 2, m: 0 }}>
        {Object.entries(values).map(([name, value]) => (
          <Box key={name}>
            <Typography component="dt" variant="caption" color="text.secondary">
              {name}
            </Typography>
            <Typography component="dd" variant="body2" sx={{ m: 0, overflowWrap: "anywhere" }}>
              {value}
            </Typography>
          </Box>
        ))}
      </Box>
    </Box>
  );
}

export default function ClaimDetails({ row, lines, onDocuments }) {
  const unique = (key) => [...new Set(lines.map((line) => line[key]))];
  return (
    <Box component="section" aria-label={"Details for " + row.code} sx={{ p: { xs: 0, sm: 1.5 }, mt: 1 }}>
      <Box
        sx={{ display: "flex", flexWrap: "wrap", gap: 1, alignItems: "center", justifyContent: "space-between", mb: 2 }}
      >
        <Typography component="h3" variant="subtitle1" color="primary" fontWeight={600}>
          Claim details
        </Typography>
        <Button variant="outlined" size="small" startIcon={<AttachFile />} onClick={onDocuments}>
          Supporting documents
        </Button>
      </Box>
      <Box
        sx={{ display: "grid", gap: 1.5, gridTemplateColumns: { xs: "minmax(0,1fr)", md: "repeat(3,minmax(0,1fr))" } }}
      >
        <Fields title="Member" values={{ "Member name": row.memberName, "Member ID": row.member }} />
        <Fields
          title="Care provider"
          values={{
            Doctor: unique("doctor").length > 1 ? "Multiple doctors" : unique("doctorName")[0],
            "Doctor code": unique("doctor").join(", "),
            Hospital: unique("hospitalName").join(", "),
            "Hospital code": unique("hospital").join(", "),
          }}
        />
        <Fields
          title="Availment"
          values={{
            "Claim availment from": formatDate(unique("from").sort()[0]),
            "Claim availment to": formatDate(unique("to").sort().at(-1)),
          }}
        />
      </Box>
      <Typography component="h4" variant="subtitle2" sx={{ mt: 2.5, mb: 1.5 }}>
        Claim lines
      </Typography>
      <Box sx={{ display: "grid", gap: 1.5, gridTemplateColumns: "repeat(auto-fit,minmax(min(310px,100%),1fr))" }}>
        {lines.map((line) => (
          <Fields
            key={line.line}
            title={"Line " + line.line + " · " + line.service}
            values={{
              "LOA code": line.link,
              "Payment receiver": line.receiver,
              Doctor: line.doctorName,
              Status: <Chip size="small" label={line.outcome} />,
              "Availment from": formatDate(line.from),
              "Availment to": formatDate(line.to),
            }}
          />
        ))}
      </Box>
    </Box>
  );
}
