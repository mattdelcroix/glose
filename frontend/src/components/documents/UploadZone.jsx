/**
 * components/documents/UploadZone.jsx : ÉTAPE 1 côté interface : importer des PDF
 * ----------------------------------------------------------------------------
 * Zone de glisser-déposer + bouton « Parcourir ». Filtre côté client les
 * fichiers non PDF (le backend revalide de toute façon : ne jamais faire
 * confiance au client).
 */
import { useRef, useState } from 'react';
import { UploadCloud } from 'lucide-react';
import { Spinner } from '../common/Spinner.jsx';

export function UploadZone({ onUpload, uploading }) {
  const inputRef = useRef(null);
  const [dragOver, setDragOver] = useState(false);
  const [rejected, setRejected] = useState([]);

  function handleFiles(fileList) {
    const files = Array.from(fileList);
    const pdfs = files.filter((f) => f.type === 'application/pdf' || f.name.toLowerCase().endsWith('.pdf'));
    setRejected(files.filter((f) => !pdfs.includes(f)).map((f) => f.name));
    if (pdfs.length > 0) onUpload(pdfs);
  }

  return (
    <div>
      <div
        onDragOver={(e) => {
          e.preventDefault();
          setDragOver(true);
        }}
        onDragLeave={() => setDragOver(false)}
        onDrop={(e) => {
          e.preventDefault();
          setDragOver(false);
          if (!uploading) handleFiles(e.dataTransfer.files);
        }}
        className={`flex flex-col items-center justify-center gap-3 rounded-2xl border-2 border-dashed px-6 py-10 text-center transition ${
          dragOver ? 'border-indigo-500 bg-indigo-50' : 'border-slate-300 bg-white'
        }`}
      >
        {uploading ? (
          <>
            <Spinner label="Indexation en cours" className="h-8 w-8" />
            <p className="text-sm text-slate-600">
              Extraction du texte, découpage et calcul des embeddings…
              <br />
              <span className="text-slate-400">Cela peut prendre quelques secondes par document.</span>
            </p>
          </>
        ) : (
          <>
            <UploadCloud className="h-10 w-10 text-indigo-500" aria-hidden />
            <div>
              <p className="font-medium">Glissez vos fichiers PDF ici</p>
              <p className="text-sm text-slate-500">ou</p>
            </div>
            <button
              type="button"
              onClick={() => inputRef.current?.click()}
              className="rounded-lg bg-indigo-600 px-4 py-2 text-sm font-medium text-white shadow-sm hover:bg-indigo-700"
            >
              Parcourir…
            </button>
            <p className="text-xs text-slate-400">Plusieurs fichiers possibles, 20 Mo maximum chacun</p>
          </>
        )}
        <input
          ref={inputRef}
          type="file"
          accept="application/pdf,.pdf"
          multiple
          hidden
          data-testid="file-input"
          onChange={(e) => {
            handleFiles(e.target.files);
            e.target.value = ''; // permet de re-sélectionner le même fichier
          }}
        />
      </div>
      {rejected.length > 0 && (
        <p className="mt-2 text-sm text-amber-700">Ignorés (pas des PDF) : {rejected.join(', ')}</p>
      )}
    </div>
  );
}
