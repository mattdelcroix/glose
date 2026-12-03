/**
 * pages/DocumentsPage.jsx : page de gestion des documents
 * ----------------------------------------------------------------------------
 * Assemble : zone d'import, rapport du dernier import, liste des documents.
 * L'état vient du hook useDocuments, passé par App (partagé avec le chat).
 */
import { UploadZone } from '../components/documents/UploadZone.jsx';
import { UploadReport } from '../components/documents/UploadReport.jsx';
import { DocumentList } from '../components/documents/DocumentList.jsx';
import { ErrorBanner } from '../components/common/ErrorBanner.jsx';
import { Spinner } from '../components/common/Spinner.jsx';

export function DocumentsPage({ docs }) {
  const { documents, loading, uploading, error, lastReport, upload, remove, clearError } = docs;
  const totalChunks = documents.reduce((sum, d) => sum + d.chunkCount, 0);

  return (
    <div className="h-full overflow-y-auto">
      <div className="mx-auto max-w-3xl space-y-6 px-4 py-8 sm:px-6">
        <div>
          <h1 className="text-2xl font-semibold tracking-tight">Documents</h1>
          <p className="mt-1 text-sm text-slate-500">
            Chaque PDF est découpé en passages (chunks), transformé en vecteurs et indexé dans ChromaDB pour la recherche sémantique.
          </p>
        </div>

        <UploadZone onUpload={upload} uploading={uploading} />
        <ErrorBanner message={error} onClose={clearError} />
        <UploadReport results={lastReport} />

        <section>
          <div className="mb-3 flex items-baseline justify-between">
            <h2 className="font-semibold">Documents indexés</h2>
            {documents.length > 0 && (
              <span className="text-xs text-slate-500">
                {documents.length} document{documents.length > 1 ? 's' : ''} · {totalChunks} chunks
              </span>
            )}
          </div>
          {loading ? (
            <div className="flex justify-center py-8">
              <Spinner />
            </div>
          ) : (
            <DocumentList documents={documents} onDelete={remove} />
          )}
        </section>
      </div>
    </div>
  );
}
