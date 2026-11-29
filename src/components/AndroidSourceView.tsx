import React, { useMemo, useState } from 'react';
import { Copy, Check, FileCode2, Download } from 'lucide-react';
import { AnalyzerConfig, DisplaySettings } from '../types/vision';
import {
  downloadAndroidProjectZip,
  generateAndroidProjectFiles,
} from '../engine/androidProjectGenerator';

interface AndroidSourceViewProps {
  config: AnalyzerConfig;
  displaySettings: DisplaySettings;
}

export const AndroidSourceView: React.FC<AndroidSourceViewProps> = ({
  config,
  displaySettings,
}) => {
  const files = useMemo(
    () => generateAndroidProjectFiles(config, displaySettings),
    [config, displaySettings],
  );
  const [selectedPath, setSelectedPath] = useState<string>(files[0].path);
  const [copied, setCopied] = useState<boolean>(false);
  const [downloading, setDownloading] = useState<boolean>(false);

  const activeFile = files.find((f) => f.path === selectedPath) ?? files[0];

  const handleCopy = async () => {
    await navigator.clipboard.writeText(activeFile.content);
    setCopied(true);
    setTimeout(() => setCopied(false), 1600);
  };

  const handleDownload = async () => {
    setDownloading(true);
    try {
      await downloadAndroidProjectZip(config, displaySettings);
    } finally {
      setDownloading(false);
    }
  };

  return (
    <div className={displaySettings.layoutDensity === 'compact' ? 'space-y-4' : 'space-y-6'}>
      <div className="flex flex-wrap items-center justify-between gap-4 border-b border-slate-200 dark:border-slate-800 pb-4">
        <div>
          <h2 className="text-base font-semibold text-slate-900 dark:text-slate-100">
            Generated Android Studio Project
          </h2>
          <p className="mt-1 text-xs text-slate-500 dark:text-slate-400">
            Includes MainActivity with in-app display/coordinate settings, draggable floating overlay in OilOverlayService, Gradle scripts, and calibrated OilVisionAnalyzer.kt.
          </p>
        </div>

        <button
          type="button"
          onClick={handleDownload}
          disabled={downloading}
          className="inline-flex items-center gap-2 rounded-lg bg-emerald-600 px-4 py-2 text-xs font-semibold text-white hover:bg-emerald-500 disabled:opacity-60 transition-colors whitespace-nowrap shrink-0"
        >
          <Download className="h-3.5 w-3.5" />
          {downloading ? 'Packaging ZIP...' : 'Download Full Android ZIP'}
        </button>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
        <div className="lg:col-span-4 rounded-xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900/60 overflow-hidden">
          <div className="px-4 py-3 border-b border-slate-200 dark:border-slate-800 text-xs font-semibold text-slate-700 dark:text-slate-300">
            Project Files ({files.length})
          </div>
          <div className="divide-y divide-slate-200 dark:divide-slate-800/60">
            {files.map((file) => {
              const shortName = file.path.split('/').pop() ?? file.path;
              const dirPath = file.path.slice(0, file.path.length - shortName.length - 1);
              const active = file.path === activeFile.path;
              return (
                <button
                  key={file.path}
                  type="button"
                  onClick={() => setSelectedPath(file.path)}
                  className={`w-full text-left px-4 py-2.5 transition-colors flex items-start gap-2.5 ${
                    active
                      ? 'bg-slate-100 dark:bg-slate-800/90 text-slate-900 dark:text-white'
                      : 'text-slate-700 dark:text-slate-300 hover:bg-slate-50 dark:hover:bg-slate-800/40'
                  }`}
                >
                  <FileCode2 className="h-4 w-4 mt-0.5 text-slate-400 shrink-0" />
                  <div className="min-w-0">
                    <div className="text-xs font-mono font-medium truncate">{shortName}</div>
                    <div className="text-[11px] font-mono text-slate-500 truncate">
                      {dirPath || '.'}
                    </div>
                  </div>
                </button>
              );
            })}
          </div>
        </div>

        <div className="lg:col-span-8 rounded-xl border border-slate-200 dark:border-slate-800 bg-[#0D1117] dark:bg-[#060911] overflow-hidden">
          <div className="flex items-center justify-between gap-4 px-4 py-3 border-b border-slate-800 bg-slate-900/90">
            <span className="text-xs font-mono text-slate-300 truncate">
              {activeFile.path}
            </span>
            <button
              type="button"
              onClick={handleCopy}
              className="inline-flex items-center gap-1.5 rounded-md border border-slate-700 bg-slate-800 px-3 py-1.5 text-xs font-medium text-slate-200 hover:bg-slate-700 transition-colors whitespace-nowrap shrink-0"
            >
              {copied ? <Check className="h-3.5 w-3.5 text-emerald-400" /> : <Copy className="h-3.5 w-3.5" />}
              {copied ? 'Copied' : 'Copy File'}
            </button>
          </div>

          <pre className="p-4 text-xs font-mono leading-relaxed text-slate-200 overflow-x-auto max-h-[620px]">
            <code>{activeFile.content}</code>
          </pre>
        </div>
      </div>
    </div>
  );
};
