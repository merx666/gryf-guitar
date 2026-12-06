import React, { useState, useRef, useEffect } from 'react';
import { X, FolderUp, FileCode, CheckCircle2, AlertCircle, Play } from 'lucide-react';
import { NoteHit } from '../types';
import { sfx } from '../audio/sfxPlayer';
import { useTranslation } from '../i18n/LanguageContext';
import { parseAsciiTab } from '../utils/asciiTabParser';
import { trackEvent } from '../lib/analytics';

interface TabImportModalProps {
  isOpen: boolean;
  onClose: () => void;
  onLoadCustomSong: (title: string, artist: string, notes: NoteHit[]) => void;
}

export const TabImportModal: React.FC<TabImportModalProps> = ({
  isOpen,
  onClose,
  onLoadCustomSong,
}) => {
  const { language } = useTranslation();
  const isPl = language === 'pl';
  const [dragOver, setDragOver] = useState(false);
  const [fileName, setFileName] = useState<string | null>(null);
  const [statusMessage, setStatusMessage] = useState<string | null>(null);
  const [parsedNotes, setParsedNotes] = useState<NoteHit[] | null>(null);
  const fileInputRef = useRef<HTMLInputElement>(null);

  useEffect(() => {
    if (!isOpen) return;
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') onClose();
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [isOpen, onClose]);

  if (!isOpen) return null;

  const handleFiles = (files: FileList | null) => {
    if (!files || files.length === 0) return;
    const file = files[0];
    setFileName(file.name);
    setParsedNotes(null);

    const ext = file.name.split('.').pop()?.toLowerCase() ?? '';
    setStatusMessage(isPl ? `Wczytywanie pliku ${file.name}...` : `Parsing ${file.name}...`);

    if (ext === 'gp' || ext === 'gp3' || ext === 'gp4' || ext === 'gp5' || ext === 'gpx') {
      setStatusMessage(
        isPl
          ? 'Format binarny Guitar Pro (.gp/.gpx) nie ma jeszcze wbudowanego dekodera w tej wersji przeglądarkowej. Wyeksportuj tabulaturę do pliku ASCII (.txt) lub JSON NoteHit[].'
          : 'Binary Guitar Pro (.gp/.gpx) decoding is experimental and not yet bundled client-side. Export your chart to ASCII (.txt) or NoteHit[] JSON.',
      );
      return;
    }

    const reader = new FileReader();
    reader.onload = (e) => {
      try {
        const text = String(e.target?.result ?? '');
        if (ext === 'json') {
          const json: unknown = JSON.parse(text);
          const candidate = Array.isArray(json)
            ? json
            : typeof json === 'object' && json !== null && Array.isArray((json as { notes?: unknown }).notes)
            ? (json as { notes: unknown[] }).notes
            : null;
          if (!candidate) {
            throw new Error('Expected JSON array of NoteHit entries');
          }
          const validNotes = candidate.filter(
            (n): n is NoteHit =>
              typeof n === 'object' &&
              n !== null &&
              typeof (n as NoteHit).string === 'number' &&
              typeof (n as NoteHit).fret === 'number' &&
              typeof (n as NoteHit).time === 'number',
          );
          if (validNotes.length === 0) {
            throw new Error('Zero valid NoteHit notes found in JSON');
          }
          setParsedNotes(validNotes);
          setStatusMessage(
            isPl
              ? `Gotowe! Wczytano ${validNotes.length} nut z formatu JSON.`
              : `Ready! Loaded ${validNotes.length} NoteHit notes from JSON.`,
          );
          trackEvent('tab_import_completed', { format: 'json', note_count: validNotes.length });
          sfx.play('hit_perfect');
          return;
        }

        if (ext === 'txt' || ext === 'tab') {
          const notes = parseAsciiTab(text, 110, 4);
          if (notes.length === 0) {
            setStatusMessage(
              isPl
                ? 'Nie wykryto bloków 6-strunowej tabulatury ASCII (np. e|--- B|--- G|--- D|--- A|--- E|---).'
                : 'No valid 6-string ASCII tablature blocks (e|... B|... G|... D|... A|... E|...) found in file.',
            );
            return;
          }
          setParsedNotes(notes);
          setStatusMessage(
            isPl
              ? `Przetworzono tabulaturę ASCII: wykryto ${notes.length} nut.`
              : `Parsed ASCII tablature: ${notes.length} notes ready for the highway.`,
          );
          trackEvent('tab_import_completed', { format: 'ascii_txt', note_count: notes.length });
          sfx.play('hit_perfect');
          return;
        }

        setStatusMessage(
          isPl
            ? 'Nieobsługiwane rozszerzenie. Użyj pliku .txt (tabulatura ASCII) lub .json (NoteHit[]).'
            : 'Unsupported file extension. Please upload an ASCII tab (.txt/.tab) or NoteHit[] chart (.json).',
        );
      } catch {
        setStatusMessage(
          isPl
            ? 'Błąd odczytu pliku tabulatury. Sprawdź składnię JSON lub format ASCII.'
            : 'Could not parse tab file. Verify JSON structure or 6-string ASCII format.',
        );
      }
    };

    reader.readAsText(file);
  };

  const handleStartPlaying = () => {
    if (!parsedNotes || parsedNotes.length === 0) return;
    const title = fileName ? fileName.replace(/\.[^/.]+$/, '') : isPl ? 'Własny Utwór' : 'Custom Chart';
    sfx.play('click_subtle');
    onLoadCustomSong(title, isPl ? 'Własna Tabulatura' : 'Custom Tab', parsedNotes);
    onClose();
  };

  return (
    <div
      onClick={(e) => {
        if (e.target === e.currentTarget) onClose();
      }}
      className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/85 backdrop-blur-md select-none animate-in fade-in"
    >
      <div className="relative w-full max-w-xl bg-zinc-900 border border-zinc-800 rounded-2xl shadow-2xl overflow-hidden flex flex-col">
        <div className="flex items-center justify-between px-6 py-4 border-b border-zinc-800">
          <div className="flex items-center gap-3">
            <div className="w-10 h-10 rounded-xl bg-purple-500/10 border border-purple-500/20 flex items-center justify-center text-purple-400">
              <FolderUp className="w-5 h-5" />
            </div>
            <div>
              <h3 className="text-base font-bold text-white">
                {isPl ? 'Import Tabulatury Gitarowej' : 'Import Guitar Tab Chart'}
              </h3>
              <p className="text-xs text-zinc-400">
                {isPl
                  ? 'Wspierane formaty: JSON NoteHit[] (.json) i tabulatury ASCII (.txt / .tab)'
                  : 'Supported natively: NoteHit[] (.json) & 6-string ASCII tablature (.txt / .tab)'}
              </p>
            </div>
          </div>
          <button
            onClick={onClose}
            aria-label={isPl ? 'Zamknij' : 'Close'}
            className="p-2 rounded-lg text-zinc-400 hover:text-white hover:bg-zinc-800 transition-colors cursor-pointer"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        <div className="p-6 flex flex-col gap-4">
          <div
            onDragOver={(e) => {
              e.preventDefault();
              setDragOver(true);
            }}
            onDragLeave={() => setDragOver(false)}
            onDrop={(e) => {
              e.preventDefault();
              setDragOver(false);
              handleFiles(e.dataTransfer.files);
            }}
            onClick={() => fileInputRef.current?.click()}
            className={`cursor-pointer p-8 rounded-2xl border-2 border-dashed flex flex-col items-center justify-center text-center transition-all ${
              dragOver
                ? 'border-purple-500 bg-purple-500/10'
                : 'border-zinc-700 bg-zinc-950 hover:border-zinc-500'
            }`}
          >
            <input
              ref={fileInputRef}
              type="file"
              accept=".json,.txt,.tab,.gp,.gp3,.gp4,.gp5,.gpx"
              className="hidden"
              onChange={(e) => handleFiles(e.target.files)}
            />
            <FileCode className="w-12 h-12 text-purple-400 mb-3" />
            <p className="text-sm font-semibold text-white mb-1">
              {isPl ? 'Przeciągnij i upuść plik .json lub .txt tutaj' : 'Drag & drop a .json or ASCII .txt tab here'}
            </p>
            <p className="text-xs text-zinc-400">
              {isPl ? 'lub kliknij, aby wybrać z dysku' : 'or click to browse from your computer'}
            </p>
          </div>

          {statusMessage && (
            <div className="flex items-center gap-3 p-3.5 rounded-xl bg-zinc-950 border border-zinc-800 text-xs">
              {parsedNotes ? (
                <CheckCircle2 className="w-4 h-4 text-emerald-400 shrink-0" />
              ) : (
                <AlertCircle className="w-4 h-4 text-amber-400 shrink-0" />
              )}
              <span className="text-zinc-300">{statusMessage}</span>
            </div>
          )}

          {parsedNotes && (
            <button
              onClick={handleStartPlaying}
              className="w-full flex items-center justify-center gap-2 py-3 rounded-xl bg-emerald-600 hover:bg-emerald-500 text-white font-bold text-sm uppercase tracking-wider transition-all shadow-lg shadow-emerald-950/40 cursor-pointer"
            >
              <Play className="w-4 h-4 fill-white" />
              {isPl ? 'Rozpocznij Grę na Autostradzie Nut' : 'Play Chart on Note Highway'}
            </button>
          )}
        </div>
      </div>
    </div>
  );
};
