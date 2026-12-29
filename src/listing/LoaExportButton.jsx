import { useId, useState } from "react";
import { Button, CircularProgress, Menu, MenuItem } from "@mui/material";
import FileDownloadOutlined from "@mui/icons-material/FileDownloadOutlined";
import { LOA_EXPORT_FORMATS } from "./format.js";

export default function LoaExportButton({ exporting, disabled, onExport }) {
  const [anchor, setAnchor] = useState(null);
  const menuId = useId();
  const pick = (format) => {
    setAnchor(null);
    onExport(format);
  };
  return (
    <>
      <Button
        variant="outlined"
        aria-haspopup="true"
        aria-controls={anchor ? menuId : undefined}
        aria-expanded={Boolean(anchor)}
        disabled={disabled || Boolean(exporting)}
        onClick={(event) => setAnchor(event.currentTarget)}
        startIcon={exporting ? <CircularProgress size={16} aria-hidden /> : <FileDownloadOutlined />}
      >
        {exporting ? `Exporting ${exporting.toUpperCase()}…` : "Export"}
      </Button>
      <Menu
        id={menuId}
        anchorEl={anchor}
        open={Boolean(anchor)}
        onClose={() => setAnchor(null)}
        MenuListProps={{ "aria-label": "Export format" }}
      >
        {LOA_EXPORT_FORMATS.map(({ value, label }) => (
          <MenuItem key={value} onClick={() => pick(value)}>
            {label}
          </MenuItem>
        ))}
      </Menu>
    </>
  );
}
