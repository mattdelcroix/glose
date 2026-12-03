/**
 * hooks/useDocuments.js : état et actions de la page « Documents »
 * ----------------------------------------------------------------------------
 * Un hook personnalisé sépare la LOGIQUE (appels API, chargement, erreurs)
 * de l'AFFICHAGE (composants). Les composants restent simples et le hook peut
 * être réutilisé (ex. le sélecteur de document dans le chat).
 */
import { useCallback, useEffect, useState } from 'react';
import { api } from '../services/api.js';

export function useDocuments() {
  const [documents, setDocuments] = useState([]);
  const [loading, setLoading] = useState(true);
  const [uploading, setUploading] = useState(false);
  const [error, setError] = useState(null);
  const [lastReport, setLastReport] = useState(null); // résultat du dernier upload

  const refresh = useCallback(async () => {
    try {
      setDocuments(await api.listDocuments());
      setError(null);
    } catch (err) {
      setError(err.message);
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    refresh();
  }, [refresh]);

  /** Envoie les PDF au backend (extraction → chunks → embeddings → ChromaDB). */
  const upload = useCallback(
    async (files) => {
      if (files.length === 0) return;
      setUploading(true);
      setError(null);
      setLastReport(null);
      try {
        setLastReport(await api.uploadDocuments(files));
        await refresh();
      } catch (err) {
        setError(err.message);
      } finally {
        setUploading(false);
      }
    },
    [refresh],
  );

  const remove = useCallback(async (id) => {
    try {
      await api.deleteDocument(id);
      setDocuments((docs) => docs.filter((d) => d.id !== id));
    } catch (err) {
      setError(err.message);
    }
  }, []);

  return { documents, loading, uploading, error, lastReport, upload, remove, clearError: () => setError(null) };
}
