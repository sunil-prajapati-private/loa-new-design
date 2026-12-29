import { Box, Button, MenuItem, Select, Typography } from "@mui/material";
import ChevronLeft from "@mui/icons-material/ChevronLeft";
import ChevronRight from "@mui/icons-material/ChevronRight";

export default function ListingPagination({
  label,
  page,
  size,
  sizes,
  loading,
  hasPrevious,
  hasNext,
  onPage,
  onSize,
  children,
}) {
  return (
    <Box
      component="nav"
      aria-label={`${label} pagination`}
      sx={{
        display: "grid",
        alignItems: "center",
        gap: 1.5,
        px: 2,
        py: 1.5,
        gridTemplateColumns: { xs: "minmax(0, 1fr)", md: "minmax(0, 1fr) auto minmax(0, 1fr)" },
        gridTemplateAreas: { xs: '"page" "summary" "controls"', md: '"summary page controls"' },
        backgroundColor: "#f8fafc",
        borderTop: "1px solid",
        borderColor: "divider",
      }}
    >
      <Box
        sx={{
          gridArea: "summary",
          minWidth: 0,
          display: "flex",
          flexWrap: "wrap",
          gap: 1,
          alignItems: "center",
          justifyContent: { xs: "center", md: "flex-start" },
          color: "text.secondary",
        }}
      >
        {children}
      </Box>
      <Typography
        component="span"
        variant="body2"
        aria-current="page"
        aria-live="polite"
        sx={{
          gridArea: "page",
          justifySelf: "center",
          whiteSpace: "nowrap",
          fontWeight: 700,
          fontVariantNumeric: "tabular-nums",
          color: "#0053cc",
          backgroundColor: "#eaf2ff",
          border: "1px solid #c5d9fb",
          borderRadius: 2,
          px: 2,
          py: 0.75,
        }}
      >
        Page {page + 1}
      </Typography>
      <Box
        sx={{
          gridArea: "controls",
          minWidth: 0,
          display: "flex",
          flexWrap: "wrap",
          gap: 1,
          alignItems: "center",
          justifyContent: { xs: "center", md: "flex-end" },
        }}
      >
        <Select
          size="small"
          value={size}
          disabled={loading}
          sx={{ backgroundColor: "background.paper", fontSize: 14 }}
          inputProps={{ "aria-label": `${label} per page` }}
          onChange={(event) => onSize(Number(event.target.value))}
        >
          {sizes.map((value) => (
            <MenuItem key={value} value={value}>
              {value} per page
            </MenuItem>
          ))}
        </Select>
        <Box sx={{ display: "flex", gap: 0.75 }}>
          <Button
            size="small"
            variant="outlined"
            startIcon={<ChevronLeft />}
            disabled={loading || !hasPrevious}
            onClick={() => onPage(page - 1)}
            aria-label={`Previous ${label.toLowerCase()} page`}
            sx={{ textTransform: "none", minHeight: 36 }}
          >
            Previous
          </Button>
          <Button
            size="small"
            variant="outlined"
            endIcon={<ChevronRight />}
            disabled={loading || !hasNext}
            onClick={() => onPage(page + 1)}
            aria-label={`Next ${label.toLowerCase()} page`}
            sx={{ textTransform: "none", minHeight: 36 }}
          >
            Next
          </Button>
        </Box>
      </Box>
    </Box>
  );
}
