import { useState, useEffect, useRef } from 'react';
import { FileText, Download, Trash2, UploadCloud } from 'lucide-react';
import { AppShell } from '../components/AppShell';
import { apiCall } from '../utils/api';
export default function Reports() {
  const [rows, setRows] = useState(null),
    [error, setError] = useState(''),
    [busy, setBusy] = useState(false),
    [file, setFile] = useState(null),
    [notice, setNotice] = useState('');
  const picker = useRef();
  useEffect(() => {
    const ctrl = new AbortController();
    apiCall('/reports', { signal: ctrl.signal })
      .then((r) => setRows(r.data))
      .catch((e) => {
        if (!ctrl.signal.aborted) setError(e.message);
      });
    return () => ctrl.abort();
  }, []);
  async function run(fn) {
    setBusy(true);
    setError('');
    setNotice('');
    try {
      await fn();
    } catch (e) {
      setError(e.message);
    } finally {
      setBusy(false);
    }
  }
  function upload(e) {
    e.preventDefault();
    if (!file) return;
    run(async () => {
      if (file.size > 5242880) throw Error('Choose a file under 5 MB.');
      if (!['application/pdf', 'image/png', 'image/jpeg'].includes(file.type))
        throw Error('Use PDF, JPEG or PNG.');
      const { data } = await apiCall('/reports', {
        method: 'POST',
        headers: {
          'Content-Type': file.type,
          'X-Report-Name':
            file.name
              .replace(/\.[^.]+$/, '')
              .replace(/[^a-zA-Z0-9 _-]/g, '_')
              .slice(0, 80) || 'Report',
        },
        body: file,
      });
      setRows((old) => [data, ...(old || [])]);
      setFile(null);
      picker.current.value = '';
      setNotice('Report saved.');
    });
  }
  function download(row) {
    run(async () => {
      const blob = await apiCall('/reports/' + row.id);
      const a = document.createElement('a');
      a.href = URL.createObjectURL(blob);
      a.download = row.name;
      a.click();
      setTimeout(() => URL.revokeObjectURL(a.href), 10000);
    });
  }
  function remove(row) {
    if (window.confirm('Permanently delete ' + row.name + '?'))
      run(async () => {
        await apiCall('/reports/' + row.id, { method: 'DELETE' });
        setRows((old) => old.filter((r) => r.id !== row.id));
        setNotice('Report deleted.');
      });
  }
  return (
    <AppShell>
      <div className="td-page space-y-6">
        <p className="td-kicker">Health records</p>
        <h1 className="td-title">My reports</h1>
        <p>
          Save lab results and medical documents for your next appointment. File contents are
          encrypted in storage. Filenames remain visible to the server. Reports are never sent to
          the chat assistant.
        </p>
        <form onSubmit={upload} className="td-card space-y-5">
          <label className="flex cursor-pointer flex-col items-center gap-2 rounded-xl border border-dashed border-[#789887] bg-[#f6faf2] p-8 text-center focus-within:ring-2">
            <UploadCloud size={32} />
            <strong className="break-all">{file?.name || 'Choose a report'}</strong>
            <span className="text-sm">PDF, PNG or JPEG · Up to 5 MB</span>
            <input
              ref={picker}
              type="file"
              className="sr-only"
              accept=".pdf,.png,.jpeg,.jpg"
              onChange={(e) => setFile(e.target.files[0])}
            />
          </label>
          <button className="td-btn" disabled={!file || busy || !rows}>
            {busy ? 'Working…' : 'Upload report'}
          </button>
        </form>
        {error && (
          <p role="alert" className="text-red-800">
            {error}
          </p>
        )}
        <p role="status">{notice}</p>
        <h2 className="font-serif text-2xl">Saved files {rows && '· ' + rows.length}</h2>
        {!rows && !error && 'Loading…'}
        {rows?.length === 0 && <p>You haven’t uploaded any reports yet.</p>}
        {rows?.map((row) => (
          <div key={row.id} className="td-card flex! flex-wrap items-center gap-4">
            <FileText />
            <div className="mr-auto min-w-0 flex-1">
              <strong className="break-all">{row.name}</strong>
              <p className="text-sm text-slate-600">
                {new Date(row.createdAt).toLocaleDateString()} · {Math.ceil(row.bytes / 1024)} KB
              </p>
            </div>
            <button
              disabled={busy}
              aria-label={'Download ' + row.name}
              onClick={() => download(row)}
            >
              <Download />
            </button>
            <button
              disabled={busy}
              aria-label={'Delete ' + row.name}
              onClick={() => remove(row)}
              className="text-red-700"
            >
              <Trash2 />
            </button>
          </div>
        ))}
      </div>
    </AppShell>
  );
}
