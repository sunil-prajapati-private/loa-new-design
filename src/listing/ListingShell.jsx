import { useState } from "react";

import { Box, Avatar, Tooltip, IconButton, ListItemButton, Menu, MenuItem } from "@mui/material";
import {
  Description,
  Assignment,
  LockOpen,
  Lock,
  NotificationsNone,
  LocalHospitalOutlined,
  MedicalServicesOutlined,
} from "@mui/icons-material";
import "./listing.css";

// Only the two listing destinations are active in this offline project.
export default function ListingShell({
  loa,
  setLoa,
  physician,
  setPhysician,
  organization,
  setOrganization,
  children,
}) {
  const [open, pin] = useState(false),
    [anchor, menu] = useState(null);
  const width = open ? 264 : 80;
  return (
    <div className="listing-shell">
      <header className="listing-HeaderContainer" style={{ boxShadow: "0 2px 4px #0002" }}>
        <div className="listing-HeaderControls">
          <div className="listing-LogoWrapper">
            <img className="listing-Logo" src="./gopartner-logo.png" alt="GoPartner" />
          </div>
          <span className="listing-WelcomeText">Welcome back, {physician ? "Dr. Cruz" : "Westfield Hospital"}</span>
        </div>
        <div className="listing-HeaderControls">
          <div className="listing-BadgeContainer" data-testid="provider-type">
            {physician ? (
              <MedicalServicesOutlined sx={{ fontSize: 17 }} />
            ) : (
              <LocalHospitalOutlined sx={{ fontSize: 17 }} />
            )}
            {physician ? "Physician" : "Hospital"}
          </div>
          {physician && (
            <select
              className="listing-Selector"
              aria-label="Select hospital"
              value={organization}
              onChange={(e) => setOrganization(e.target.value)}
            >
              <option value="">Select a hospital</option>
              <option value="H01">Westfield Hospital</option>
              <option value="H02">North Park Clinic</option>
            </select>
          )}
          <div className="listing-AccountContainer">
            <span>Account Status:&nbsp;</span>Active
          </div>
          <Box sx={{ display: { xs: "none", md: "flex" } }}>
            <NotificationsNone color="primary" />
          </Box>
          <IconButton aria-label="Account" onClick={(e) => menu(e.currentTarget)}>
            <Avatar sx={{ width: 32, height: 32, fontSize: 14, bgcolor: "#0a53ca" }}>{physician ? "LC" : "WH"}</Avatar>
          </IconButton>
          <Menu anchorEl={anchor} open={!!anchor} onClose={() => menu(null)}>
            {["Westfield Hospital", "Dr. Lea Cruz"].map((x, i) => (
              <MenuItem
                key={x}
                selected={physician === !!i}
                onClick={() => {
                  setPhysician(!!i);
                  setOrganization("");
                  menu(null);
                }}
              >
                {x}
              </MenuItem>
            ))}
          </Menu>
        </div>
      </header>
      <Box
        component="nav"
        aria-label="Main"
        sx={{
          position: "fixed",
          left: 0,
          top: 64,
          bottom: 0,
          width: { xs: 56, md: width },
          borderRight: "1px solid #e5e7eb",
          boxShadow: "2px 0 6px #0000000f",
          bgcolor: "white",
          pt: 2,
          zIndex: 5,
        }}
      >
        {["Letter of Authorization", "Claims"].map((title, i) => {
          const active = loa === (i === 0);
          return (
            <Tooltip title={title} placement="right" key={title}>
              <ListItemButton
                aria-label={title}
                aria-current={active ? "page" : undefined}
                onClick={() => setLoa(!i)}
                sx={{
                  mx: "auto",
                  mb: 1,
                  gap: 1.25,
                  width: { xs: 48, md: open ? 248 : 48 },
                  height: 48,
                  px: 0,
                  borderRadius: 1.25,
                  justifyContent: "center",
                  bgcolor: active ? "#1d4ed8" : "transparent",
                  color: active ? "white" : "#0a53ca",
                  "&:hover": { bgcolor: active ? "#1d4ed8" : "#e0f2ff" },
                }}
              >
                {i ? <Assignment /> : <Description />}
                {open && <Box sx={{ display: { xs: "none", md: "block" } }}>{title}</Box>}
              </ListItemButton>
            </Tooltip>
          );
        })}
        <IconButton
          aria-label="Pin menu"
          onClick={() => pin(!open)}
          sx={{
            display: { xs: "none", md: "flex" },
            position: "absolute",
            bottom: 0,
            width: "100%",
            borderRadius: 0,
            bgcolor: "#0a53ca",
            color: "white",
            "&:hover": { bgcolor: "#0049ae" },
          }}
        >
          {open ? <Lock /> : <LockOpen />}
        </IconButton>
      </Box>
      <Box component="main" sx={{ minHeight: "100vh", ml: { xs: "56px", md: width + "px" }, pt: "64px", minWidth: 0 }}>
        {children}
      </Box>
    </div>
  );
}
