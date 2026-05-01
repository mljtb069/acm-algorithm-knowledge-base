import { Routes, Route } from 'react-router-dom';
import { AppLayout } from './components/layout/AppLayout';
import { HomeView } from './components/HomeView';
import { KnowledgeView } from './components/KnowledgeView';
import { useUiStore } from './stores/uiStore';
import { ImportDialog } from './components/dialogs/ImportDialog';
import { ExportDialog } from './components/dialogs/ExportDialog';
import { BackupDialog } from './components/dialogs/BackupDialog';
import { ConfirmDialog } from './components/dialogs/ConfirmDialog';
import { CategoryManager } from './components/dialogs/CategoryManager';
import { CategoryExportDialog } from './components/dialogs/CategoryExportDialog';
import { CategoryKnowledgeManager } from './components/dialogs/CategoryKnowledgeManager';
import { Toast } from './components/common/Toast';

export default function App() {
  const activeDialog = useUiStore(s => s.activeDialog);
  const toastMessage = useUiStore(s => s.toastMessage);

  return (
    <>
      <Routes>
        <Route element={<AppLayout />}>
          <Route path="/" element={<HomeView />} />
          <Route path="/knowledge/:uuid" element={<KnowledgeView />} />
        </Route>
      </Routes>

      {activeDialog === 'import' && <ImportDialog />}
      {activeDialog === 'export' && <ExportDialog />}
      {activeDialog === 'backup' && <BackupDialog />}
      {activeDialog === 'confirmDelete' && <ConfirmDialog />}
      {activeDialog === 'categoryManager' && <CategoryManager />}
      {activeDialog === 'categoryExport' && <CategoryExportDialog />}
      {activeDialog === 'categoryKnowledgeManager' && <CategoryKnowledgeManager />}

      {toastMessage && <Toast />}
    </>
  );
}
