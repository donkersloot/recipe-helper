import { useState } from 'preact/compat';
import type { Recipe } from '../../../src/types.js';
import { importRecipe } from '../api.js';

interface Props {
  onSuccess: (recipe: Recipe) => void;
  onClose: () => void;
}

export function ImportDialog({ onSuccess, onClose }: Props) {
  const [mode, setMode] = useState<'url' | 'text'>('url');
  const [url, setUrl] = useState('');
  const [text, setText] = useState('');
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const handleSubmit = async (e: Event) => {
    e.preventDefault();
    setError(null);
    setLoading(true);

    try {
      const recipe = await importRecipe(
        mode === 'url' ? url.trim() : undefined,
        mode === 'text' ? text.trim() : undefined
      );
      onSuccess(recipe);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Import failed');
    } finally {
      setLoading(false);
    }
  };

  return (
    <div class="modal-overlay" onClick={onClose}>
      <div class="modal" onClick={(e) => e.stopPropagation()}>
        <div class="modal-header">
          <h2>Import Recipe</h2>
          <button class="btn-close" onClick={onClose}>
            ×
          </button>
        </div>

        <div class="modal-tabs">
          <button
            class={`tab ${mode === 'url' ? 'active' : ''}`}
            onClick={() => setMode('url')}
          >
            From URL
          </button>
          <button
            class={`tab ${mode === 'text' ? 'active' : ''}`}
            onClick={() => setMode('text')}
          >
            Paste Text
          </button>
        </div>

        <form onSubmit={handleSubmit} class="modal-body">
          {mode === 'url' ? (
            <div class="form-group">
              <label for="url-input">Recipe URL:</label>
              <input
                id="url-input"
                type="url"
                value={url}
                onInput={(e) => setUrl((e.target as HTMLInputElement).value)}
                placeholder="https://example.com/recipe"
                required
                disabled={loading}
              />
            </div>
          ) : (
            <div class="form-group">
              <label for="text-input">Recipe text:</label>
              <textarea
                id="text-input"
                value={text}
                onInput={(e) => setText((e.target as HTMLTextAreaElement).value)}
                placeholder="Paste your recipe here..."
                rows={12}
                required
                disabled={loading}
              />
            </div>
          )}

          {error && <div class="form-error">{error}</div>}

          <div class="modal-actions">
            <button type="button" class="btn" onClick={onClose} disabled={loading}>
              Cancel
            </button>
            <button type="submit" class="btn btn-primary" disabled={loading}>
              {loading ? 'Importing...' : 'Import'}
            </button>
          </div>
        </form>
      </div>
    </div>
  );
}
