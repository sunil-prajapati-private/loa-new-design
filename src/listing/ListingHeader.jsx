import { Box, Button, Typography } from "@mui/material";

export default function ListingHeader({ loa, physician, onAdd }) {
  return (
    <Box
      sx={{
        display: "flex",
        gap: 1.5,
        flexWrap: "wrap",
        py: 2,
        justifyContent: "space-between",
        alignItems: "center",
        borderBottom: "1px solid #c7c8d2",
      }}
    >
      <Typography component="h1" sx={{ fontWeight: 600, fontSize: { xs: 20, md: 24 }, color: "#0a53ca" }}>
        {loa ? "Letter of Authorization" : "Claims"}
      </Typography>
      <Button
        variant="contained"
        disableElevation
        onClick={onAdd}
        disabled={loa && physician}
        sx={{ minHeight: 44, px: 2.5, borderRadius: 1 }}
      >
        {loa ? "Add LOA" : "Add a Claim"}
      </Button>
    </Box>
  );
}
