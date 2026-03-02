import { useState, useRef } from 'react';
import { parseCSV, generateCSVTemplate } from '../../services/csvImportService.js';
import type { CSVParseResult } from '../../services/csvImportService.js';
import { useCellStore } from '../../stores/cellStore.js';
import { downloadFile } from '../../services/exportService.js';
import { Tooltip } from '../ui/Tooltip.js';

interface CSVImportModalProps {
  onClose: () => void;
}

type ImportState = 'idle' | 'preview' | 'done';

export function CSVImportModal({ onClose }: CSVImportModalProps) {
  const [state, setState] = useState<ImportState>('idle');
  const [result, setResult] = useState<CSVParseResult | null>(null);
  const [fileName, setFileName] = useState('');
  const [readError, setReadError] = useState('');
  const fileInputRef = useRef<HTMLInputElement>(null);
  const addCells = useCellStore((s) => s.addCells);

  const handleFileSelect = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;

    setFileName(file.name);
    setReadError('');

    const reader = new FileReader();
    reader.onload = (event) => {
      const text = event.target?.result as string;
      if (!text) {
        setReadError('Failed to read file contents');
        return;
      }
      const parseResult = parseCSV(text);
      setResult(parseResult);
      setState('preview');
    };
    reader.onerror = () => {
      setReadError('Failed to read file. Please check the file and try again.');
    };
    reader.readAsText(file);
  };

  const handleImport = () => {
    if (!result || result.cells.length === 0) return;
    addCells(result.cells);
    setState('done');
  };

  const handleDownloadTemplate = () => {
    const template = generateCSVTemplate();
    downloadFile(template, 'cellpredict-template.csv', 'text/csv');
  };

  const handleReset = () => {
    setState('idle');
    setResult(null);
    setFileName('');
    setReadError('');
    if (fileInputRef.current) {
      fileInputRef.current.value = '';
    }
  };

  return (
    <div className="border border-amber-200 rounded p-2 space-y-2 bg-amber-50/50">
      <div className="flex items-center justify-between">
        <div className="text-xs font-medium text-slate-600">Import CSV</div>
        <button
          className="text-[10px] text-slate-400 hover:text-slate-600"
          onClick={onClose}
        >
          &times;
        </button>
      </div>

      {/* Idle state — file picker */}
      {state === 'idle' && (
        <div className="space-y-2">
          <input
            ref={fileInputRef}
            type="file"
            accept=".csv"
            className="hidden"
            onChange={handleFileSelect}
          />
          <button
            className="w-full px-2 py-2 rounded text-xs font-medium bg-amber-100 text-amber-700 hover:bg-amber-200 border border-dashed border-amber-300 transition-colors"
            onClick={() => fileInputRef.current?.click()}
          >
            Choose CSV File...
          </button>

          <Tooltip content="Download a CSV template with the expected column headers">
            <button
              className="w-full px-2 py-1 rounded text-[10px] text-slate-500 hover:text-slate-700 hover:bg-slate-100 transition-colors"
              onClick={handleDownloadTemplate}
            >
              Download CSV Template
            </button>
          </Tooltip>

          {readError && (
            <div className="text-[10px] text-red-600 bg-red-50 rounded px-2 py-1">
              {readError}
            </div>
          )}
        </div>
      )}

      {/* Preview state — show parse results */}
      {state === 'preview' && result && (
        <div className="space-y-2">
          <div className="text-[10px] text-slate-500">
            File: {fileName}
          </div>

          {/* Success count */}
          {result.cells.length > 0 && (
            <div className="text-[10px] text-green-700 bg-green-50 rounded px-2 py-1">
              {result.cells.length} cell{result.cells.length !== 1 ? 's' : ''} parsed successfully
            </div>
          )}

          {/* Errors */}
          {result.errors.length > 0 && (
            <div className="space-y-1">
              <div className="text-[10px] font-medium text-red-600">
                {result.errors.length} error{result.errors.length !== 1 ? 's' : ''}
              </div>
              <div className="max-h-24 overflow-y-auto space-y-0.5">
                {result.errors.map((err, i) => (
                  <div
                    key={i}
                    className="text-[10px] text-red-600 bg-red-50 rounded px-2 py-0.5"
                  >
                    Row {err.row}, {err.field}: {err.message}
                    {err.value !== undefined && (
                      <span className="text-red-400"> (got: &quot;{err.value}&quot;)</span>
                    )}
                  </div>
                ))}
              </div>
            </div>
          )}

          {/* Warnings */}
          {result.warnings.length > 0 && (
            <div className="space-y-1">
              <div className="text-[10px] font-medium text-amber-600">
                {result.warnings.length} warning{result.warnings.length !== 1 ? 's' : ''}
              </div>
              <div className="max-h-16 overflow-y-auto space-y-0.5">
                {result.warnings.map((warn, i) => (
                  <div
                    key={i}
                    className="text-[10px] text-amber-600 bg-amber-50 rounded px-2 py-0.5"
                  >
                    {warn}
                  </div>
                ))}
              </div>
            </div>
          )}

          {/* Action buttons */}
          <div className="flex gap-1 pt-1">
            {result.cells.length > 0 && (
              <button
                className="flex-1 px-2 py-1.5 rounded text-xs font-medium bg-green-600 text-white hover:bg-green-700"
                onClick={handleImport}
              >
                Import {result.cells.length} Cell{result.cells.length !== 1 ? 's' : ''}
              </button>
            )}
            <button
              className="flex-1 px-2 py-1.5 rounded text-xs font-medium bg-slate-100 text-slate-600 hover:bg-slate-200"
              onClick={handleReset}
            >
              {result.cells.length > 0 ? 'Cancel' : 'Try Again'}
            </button>
          </div>
        </div>
      )}

      {/* Done state */}
      {state === 'done' && result && (
        <div className="space-y-2">
          <div className="text-[10px] text-green-700 bg-green-50 rounded px-2 py-2 text-center">
            Successfully imported {result.cells.length} cell{result.cells.length !== 1 ? 's' : ''}
          </div>
          <div className="flex gap-1">
            <button
              className="flex-1 px-2 py-1.5 rounded text-xs font-medium bg-slate-100 text-slate-600 hover:bg-slate-200"
              onClick={handleReset}
            >
              Import More
            </button>
            <button
              className="flex-1 px-2 py-1.5 rounded text-xs font-medium bg-blue-600 text-white hover:bg-blue-700"
              onClick={onClose}
            >
              Done
            </button>
          </div>
        </div>
      )}
    </div>
  );
}
