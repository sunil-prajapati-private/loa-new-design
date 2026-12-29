import { useEffect, useState } from "react";
import App from "./App.jsx";
import ClaimDemo from "./ClaimDemo.jsx";
import Listing from "./listing/Listing.jsx";
import ListingShell from "./listing/ListingShell.jsx";

const pages = ["loas", "claims", "loa-add", "claim-add"];

function currentPage() {
  const hash = window.location.hash.slice(1);
  if (pages.includes(hash)) return hash;
  // Keep the LOA form's in-page links and browser history usable together.
  return ["request", "member", "clinical", "procedures", "documents"].includes(hash) ? "loa-add" : "loas";
}

export default function DemoRoot() {
  const [page, setPage] = useState(currentPage);
  const [physician, setPhysician] = useState(false);
  const [organization, setOrganization] = useState("");
  const [selection, setSelection] = useState(null);
  const loa = page === "loas";

  useEffect(() => {
    function restore() {
      setSelection(null);
      setPage(currentPage());
    }
    window.addEventListener("hashchange", restore);
    return () => window.removeEventListener("hashchange", restore);
  }, []);

  function navigate(next, selected = null) {
    if (page === next && !selected) return;
    window.history.pushState(null, "", "#" + next);
    setPage(next);
    setSelection(selected);
    window.scrollTo({ top: 0, behavior: "instant" });
  }

  return (
    <>
      {(loa || page === "claims") && (
        <ListingShell
          loa={loa}
          setLoa={(next) => navigate(next ? "loas" : "claims")}
          physician={physician}
          setPhysician={(value) => {
            setSelection(null);
            setPhysician(value);
          }}
          organization={organization}
          setOrganization={(value) => {
            setSelection(null);
            setOrganization(value);
          }}
        >
          <Listing
            key={[page, physician, organization, selection?.draft.code].join("/")}
            {...{ loa, physician, organization, selection }}
            onAdd={() => navigate(loa ? "loa-add" : "claim-add")}
            onClaim={(selected) => navigate("claims", selected)}
          />
        </ListingShell>
      )}
      <App active={page === "loa-add"} onNavigate={navigate} />
      <ClaimDemo active={page === "claim-add"} onNavigate={navigate} />
    </>
  );
}
