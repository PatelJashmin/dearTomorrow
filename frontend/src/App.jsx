import { Route, Routes } from "react-router";

import { AppLayout } from "./components/layout/AppLayout.jsx";
import { ComposePage } from "./pages/ComposePage.jsx";
import { EditDraftPage } from "./pages/EditDraftPage.jsx";
import { HomePage } from "./pages/HomePage.jsx";
import { LetterDetailsPage } from "./pages/LetterDetailsPage.jsx";
import { NotFoundPage } from "./pages/NotFoundPage.jsx";
import { VaultPage } from "./pages/VaultPage.jsx";

function App() {
  return (
    <Routes>
      <Route element={<AppLayout />}>
        <Route index element={<HomePage />} />
        <Route path="compose" element={<ComposePage />} />
        <Route path="vault" element={<VaultPage />} />
        <Route path="letters/:id" element={<LetterDetailsPage />} />
        <Route path="letters/:id/edit" element={<EditDraftPage />} />
        <Route path="*" element={<NotFoundPage />} />
      </Route>
    </Routes>
  );
}

export { App };
