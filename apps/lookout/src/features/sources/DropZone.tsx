import { useRef, useState } from 'react';

const ACCEPT = '.pdf,.md,.markdown,.txt,.docx,.pptx,.xlsx,.csv,.vtt,.srt,.json,.png,.jpg,.jpeg,.webp,.gif';

/**
 * Where files are dropped, or chosen with browse: PDFs, Markdown, Word, slides, spreadsheets, transcripts. The server
 * reads what each file is from its bytes and refuses the rest, so `accept` only guides the file picker.
 */
export function DropZone({ onFiles }: { onFiles: (files: File[]) => void }) {
  const input = useRef<HTMLInputElement>(null);
  const [over, setOver] = useState(false);
  return (
    <div
      className={over ? 'src-drop over' : 'src-drop'}
      onDragOver={(e) => {
        e.preventDefault();
        setOver(true);
      }}
      onDragLeave={() => setOver(false)}
      onDrop={(e) => {
        e.preventDefault();
        setOver(false);
        onFiles([...e.dataTransfer.files]);
      }}
    >
      <span className="t-body">
        Drop files here, or{' '}
        <button type="button" className="d-more" onClick={() => input.current?.click()}>
          browse
        </button>
      </span>
      <span className="t-meta">PDF, Markdown, Word, slides, spreadsheets, call transcripts, text</span>
      <input
        ref={input}
        type="file"
        multiple
        accept={ACCEPT}
        hidden
        onChange={(e) => {
          onFiles([...(e.target.files ?? [])]);
          e.target.value = '';
        }}
      />
    </div>
  );
}
