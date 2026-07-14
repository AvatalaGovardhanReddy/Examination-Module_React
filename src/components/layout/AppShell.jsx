import { Route, Routes } from 'react-router-dom';
import Sidebar from './Sidebar.jsx';
import Topbar from './Topbar.jsx';
import WorkflowStrip from './WorkflowStrip.jsx';
import { ALL_LINKS, RequireRole, pageComponentFor } from '../../routes.jsx';
import ScrutinyBundleReview from '../../pages/post-exam/ScrutinyBundleReview.jsx';

const SCRUTINY_LINK = ALL_LINKS.find((l) => l.id === 'scrutiny');

// Port of index.html's <aside class="sidebar"> + <div class="main"> shell.
// #pageContent is kept as a real DOM id (not just a class) because
// lib/exportCsv.js's downloadReport() queries it directly, matching the old
// app's "any page with a table gets CSV export" behavior.
export default function AppShell() {
  return (
    <>
      <Sidebar />
      <div className="main">
        <Topbar />
        <div className="content" id="pageContent">
          <WorkflowStrip />
          <Routes>
            {ALL_LINKS.map((link) => (
              <Route
                key={link.id}
                path={link.path}
                element={link.roles ? <RequireRole link={link}>{pageComponentFor(link.id, link.label)}</RequireRole> : pageComponentFor(link.id, link.label)}
              />
            ))}
            {/* Full-page bundle review — a detail route off Scrutiny, not a
                sidebar destination, so it isn't part of ALL_LINKS/nav.js;
                gated with the same roles as the Scrutiny link itself. */}
            <Route
              path="/scrutiny/:bundleId"
              element={
                <RequireRole link={SCRUTINY_LINK}>
                  <ScrutinyBundleReview />
                </RequireRole>
              }
            />
          </Routes>
        </div>
      </div>
    </>
  );
}
