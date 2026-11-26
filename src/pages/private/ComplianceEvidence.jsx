
import { useEffect, useState } from 'react';
import { supabase } from '../../lib/supabase';
import './ComplianceEvidence.css';

const BUCKET = 'compliance-evidence';
const MAX_SIZE = 25 * 1024 * 1024;

export default function ComplianceEvidence({ complianceItemId }) {
  const [files, setFiles] = useState([]);
  const [selectedFile, setSelectedFile] = useState(null);
  const [loading, setLoading] = useState(true);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState('');
  const [message, setMessage] = useState('');

  async function loadFiles() {
    setLoading(true);

    const { data, error: loadError } = await supabase
      .from('compliance_evidence')
      .select('*')
      .eq('compliance_item_id', complianceItemId)
      .order('created_at', { ascending: false });

    if (loadError) {
      setError(loadError.message);
    } else {
      setFiles(data || []);
    }

    setLoading(false);
  }

  useEffect(() => {
    loadFiles();
  }, [complianceItemId]);

  async function uploadFile() {
    if (!selectedFile || busy) return;

    setError('');
    setMessage('');

    if (selectedFile.size > MAX_SIZE) {
      setError('Maximum file size is 25 MB.');
      return;
    }

    setBusy(true);

    try {
      const { data: userData, error: userError } =
        await supabase.auth.getUser();

      if (userError || !userData.user) {
        throw new Error('You must be signed in.');
      }

      const fileId = crypto.randomUUID();
      const path = `${complianceItemId}/${fileId}`;

      const { error: uploadError } = await supabase.storage
        .from(BUCKET)
        .upload(path, selectedFile, {
          contentType: selectedFile.type ||
            'application/octet-stream',
          upsert: false,
        });

      if (uploadError) throw uploadError;

      const { error: databaseError } = await supabase
        .from('compliance_evidence')
        .insert({
          compliance_item_id: complianceItemId,
          file_name: selectedFile.name,
          storage_path: path,
          file_type: selectedFile.type || null,
          file_size: selectedFile.size,
          uploaded_by: userData.user.id,
        });

      if (databaseError) {
        // Attempt to clean up the uploaded object.
        const { error: cleanupError } = await supabase.storage
          .from(BUCKET)
          .remove([path]);

        if (cleanupError) {
          throw new Error(
            `${databaseError.message}. File cleanup also failed: ` +
            cleanupError.message
          );
        }

        throw databaseError;
      }

      setSelectedFile(null);
      setMessage('Evidence uploaded successfully.');
      await loadFiles();
    } catch (err) {
      setError(err.message || 'Upload failed.');
    } finally {
      setBusy(false);
    }
  }

  async function viewFile(file) {
    setError('');

    const { data, error: urlError } = await supabase.storage
      .from(BUCKET)
      .createSignedUrl(file.storage_path, 60);

    if (urlError) {
      setError(urlError.message);
      return;
    }

    window.open(data.signedUrl, '_blank', 'noopener,noreferrer');
  }

  async function deleteFile(file) {
    if (!window.confirm(`Delete "${file.file_name}"?`)) {
      return;
    }

    setBusy(true);
    setError('');
    setMessage('');

    try {
      // Delete the database record first.
      const { data, error: databaseError } = await supabase
        .from('compliance_evidence')
        .delete()
        .eq('id', file.id)
        .select('id');

      if (databaseError) throw databaseError;

      if (!data?.length) {
        throw new Error(
          'No evidence record was deleted. Check permissions.'
        );
      }

      const { error: storageError } = await supabase.storage
        .from(BUCKET)
        .remove([file.storage_path]);

      if (storageError) {
        throw new Error(
          'Database record deleted, but storage cleanup failed: ' +
          storageError.message
        );
      }

      setMessage('Evidence deleted.');
      await loadFiles();
    } catch (err) {
      setError(err.message || 'Delete failed.');
      await loadFiles();
    } finally {
      setBusy(false);
    }
  }

  function formatSize(bytes) {
    return `${(bytes / 1024 / 1024).toFixed(2)} MB`;
  }

  return (
    <section className="evidence-panel">
      <h4>COMPLIANCE EVIDENCE</h4>

      <p>
        Upload CAD drawings, fabrication photographs,
        inspection documents, and supporting files.
      </p>

      {error && (
        <p className="evidence-error" role="alert">{error}</p>
      )}

      {message && (
        <p className="evidence-success">{message}</p>
      )}

      <div className="evidence-upload">
        <input
          type="file"
          aria-label="Select evidence file"
          disabled={busy}
          onChange={event =>
            setSelectedFile(event.target.files?.[0] || null)
          }
        />

        <button
          type="button"
          disabled={!selectedFile || busy}
          onClick={uploadFile}
        >
          {busy ? 'Working...' : 'Upload Evidence'}
        </button>
      </div>

      {loading ? (
        <p>Loading evidence...</p>
      ) : files.length === 0 ? (
        <p>No evidence uploaded yet.</p>
      ) : (
        <div className="evidence-list">
          {files.map(file => (
            <div className="evidence-file" key={file.id}>
              <div>
                <strong>{file.file_name}</strong>
                <small>
                  {formatSize(file.file_size || 0)}
                  {' · '}
                  {new Date(file.created_at)
                    .toLocaleDateString()}
                </small>
              </div>

              <div className="evidence-actions">
                <button
                  type="button"
                  disabled={busy}
                  onClick={() => viewFile(file)}
                >
                  View
                </button>

                <button
                  type="button"
                  disabled={busy}
                  onClick={() => deleteFile(file)}
                >
                  Delete
                </button>
              </div>
            </div>
          ))}
        </div>
      )}
    </section>
  );
}
