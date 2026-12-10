import { useState, type FormEvent } from 'react';
import type { PortfolioImportResult } from '@portfolio/shared';
import { importPortfolioContent } from '@/lib/api';

const maxBytes = 1024 * 1024;

export default function PortfolioImport() {
  const [content, setContent] = useState('');
  const [error, setError] = useState('');
  const [result, setResult] = useState<PortfolioImportResult | null>(null);
  const [submitting, setSubmitting] = useState(false);

  async function loadFile(file: File) {
    setResult(null);
    setError('');
    try {
      if (file.size > maxBytes) throw new Error('The JSON file must be 1 MB or smaller.');
      setContent(await file.text());
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Could not read the file.');
    }
  }

  async function submit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setError('');
    setResult(null);
    setSubmitting(true);
    try {
      if (new Blob([content]).size > maxBytes) {
        throw new Error('The JSON must be 1 MB or smaller.');
      }
      try {
        JSON.parse(content);
      } catch {
        throw new Error('Enter valid JSON or choose a .json file.');
      }
      setResult(await importPortfolioContent(content));
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Could not import the portfolio.');
    } finally {
      setSubmitting(false);
    }
  }

  return (
    <section>
      <header className="admin-header">
        <h1>Import content</h1>
        <a className="text-link" href={`${import.meta.env.BASE_URL}assets/portfolio-import.json`} download>
          Download portfolio JSON
        </a>
      </header>
      <form className="admin-form admin-import-form" onSubmit={submit}>
        <p>Upload or paste JSON with projects and trophies. Existing entries are skipped.</p>
        <div className="input-group">
          <label htmlFor="portfolio-import-file">JSON file</label>
          <input
            id="portfolio-import-file"
            type="file"
            accept=".json,application/json"
            disabled={submitting}
            onChange={(event) => {
              const file = event.currentTarget.files?.[0];
              if (file) void loadFile(file);
              event.currentTarget.value = '';
            }}
          />
        </div>
        <div className="input-group">
          <label htmlFor="portfolio-import-content">JSON content</label>
          <textarea
            id="portfolio-import-content"
            rows={10}
            value={content}
            onChange={(event) => {
              setContent(event.target.value);
              setResult(null);
              setError('');
            }}
            disabled={submitting}
            spellCheck={false}
            required
          />
        </div>
        {error && <p className="form-error" role="alert">{error}</p>}
        {result && (
          <div role="status">
            <p>Projects added: {result.projects.added} · Skipped: {result.projects.skipped}</p>
            <p>Trophies added: {result.trophies.added} · Skipped: {result.trophies.skipped}</p>
          </div>
        )}
        <button className="primary-button" type="submit" disabled={submitting || !content.trim()}>
          {submitting ? 'Importing…' : 'Import projects and trophies'}
        </button>
      </form>
    </section>
  );
}
