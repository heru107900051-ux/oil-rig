import { useEffect, useState } from 'react';
import {
  PlayCircle,
  SlidersHorizontal,
  Code2,
  Package,
  Download,
  Menu,
  X,
  Palette,
  PanelLeftClose,
  PanelLeftOpen,
  Gamepad2,
} from 'lucide-react';
import {
  AnalyzerConfig,
  DEFAULT_ANALYZER_CONFIG,
  DEFAULT_DISPLAY_SETTINGS,
  DisplaySettings,
} from './types/vision';
import { downloadAndroidProjectZip } from './engine/androidProjectGenerator';
import { SimulatorView } from './components/SimulatorView';
import { ScreenshotLabView } from './components/ScreenshotLabView';
import { ButtonConfigView } from './components/ButtonConfigView';
import { AndroidSourceView } from './components/AndroidSourceView';
import { ApkBuildGuideView } from './components/ApkBuildGuideView';
import { DisplaySettingsDrawer } from './components/DisplaySettingsDrawer';

type ActiveSection = 'simulator' | 'calibrator' | 'buttons' | 'source' | 'build';

const STORAGE_CONFIG_KEY = 'oilrp_analyzer_config_v1';
const STORAGE_DISPLAY_KEY = 'oilrp_display_settings_v1';

function loadStored<T>(key: string, fallback: T): T {
  try {
    const raw = localStorage.getItem(key);
    if (!raw) return fallback;
    return { ...fallback, ...JSON.parse(raw) };
  } catch {
    return fallback;
  }
}

const NAV_ITEMS: Array<{
  id: ActiveSection;
  label: string;
  breadcrumb: string;
  icon: typeof PlayCircle;
}> = [
  {
    id: 'simulator',
    label: 'Live Simulator',
    breadcrumb: 'Live Vision Simulator',
    icon: PlayCircle,
  },
  {
    id: 'buttons',
    label: 'Atur Tombol',
    breadcrumb: 'Pengaturan Tombol & Overlay',
    icon: Gamepad2,
  },
  {
    id: 'calibrator',
    label: 'Screenshot Lab',
    breadcrumb: 'HSV & Coordinate Calibrator',
    icon: SlidersHorizontal,
  },
  {
    id: 'source',
    label: 'Android Source',
    breadcrumb: 'Kotlin & XML Source',
    icon: Code2,
  },
  {
    id: 'build',
    label: 'APK Build Guide',
    breadcrumb: 'APK Compilation Guide',
    icon: Package,
  },
];

export default function App() {
  const [section, setSection] = useState<ActiveSection>('simulator');
  const [config, setConfig] = useState<AnalyzerConfig>(() =>
    loadStored(STORAGE_CONFIG_KEY, DEFAULT_ANALYZER_CONFIG),
  );
  const [displaySettings, setDisplaySettings] = useState<DisplaySettings>(() =>
    loadStored(STORAGE_DISPLAY_KEY, DEFAULT_DISPLAY_SETTINGS),
  );
  const [downloading, setDownloading] = useState(false);
  const [mobileNavOpen, setMobileNavOpen] = useState(false);
  const [displayDrawerOpen, setDisplayDrawerOpen] = useState(false);

  const activeNav = NAV_ITEMS.find((item) => item.id === section) ?? NAV_ITEMS[0];

  useEffect(() => {
    document.documentElement.classList.toggle('dark', displaySettings.theme === 'dark');
    try {
      localStorage.setItem(STORAGE_DISPLAY_KEY, JSON.stringify(displaySettings));
    } catch {
      // Ignore storage quota errors
    }
  }, [displaySettings]);

  useEffect(() => {
    try {
      localStorage.setItem(STORAGE_CONFIG_KEY, JSON.stringify(config));
    } catch {
      // Ignore storage quota errors
    }
  }, [config]);

  const handleExportZip = async () => {
    setDownloading(true);
    try {
      await downloadAndroidProjectZip(config, displaySettings);
    } finally {
      setDownloading(false);
    }
  };

  return (
    <div className="min-h-screen bg-slate-50 dark:bg-[#0B1120] text-slate-900 dark:text-slate-100 flex transition-colors">
      {/* Desktop Sidebar */}
      <aside
        className={`hidden md:flex md:flex-col border-r border-slate-200 dark:border-slate-800/90 bg-white dark:bg-[#0D1424] shrink-0 transition-[width] duration-200 ${
          displaySettings.sidebarCollapsed ? 'md:w-18' : 'md:w-64'
        }`}
      >
        <div className="h-16 flex items-center justify-between px-4 border-b border-slate-200 dark:border-slate-800/90">
          {!displaySettings.sidebarCollapsed && (
            <span className="font-display text-lg font-bold tracking-tight text-slate-900 dark:text-white whitespace-nowrap truncate pl-2">
              OilRP Clicker Studio
            </span>
          )}
          <button
            type="button"
            onClick={() =>
              setDisplaySettings((prev) => ({
                ...prev,
                sidebarCollapsed: !prev.sidebarCollapsed,
              }))
            }
            aria-label={
              displaySettings.sidebarCollapsed ? 'Expand sidebar' : 'Collapse sidebar'
            }
            title={displaySettings.sidebarCollapsed ? 'Perluas Sidebar' : 'Kecilkan Sidebar'}
            className="p-2 rounded-lg text-slate-500 hover:text-slate-900 dark:text-slate-400 dark:hover:text-white hover:bg-slate-100 dark:hover:bg-slate-800 transition-colors mx-auto md:mx-0"
          >
            {displaySettings.sidebarCollapsed ? (
              <PanelLeftOpen className="h-4 w-4" />
            ) : (
              <PanelLeftClose className="h-4 w-4" />
            )}
          </button>
        </div>

        <nav className="flex-1 p-3 space-y-1">
          {NAV_ITEMS.map((item) => {
            const Icon = item.icon;
            const active = item.id === section;
            return (
              <button
                key={item.id}
                type="button"
                onClick={() => setSection(item.id)}
                title={displaySettings.sidebarCollapsed ? item.label : undefined}
                className={`w-full flex items-center gap-3 px-3 py-2.5 rounded-lg text-sm font-medium transition-colors whitespace-nowrap ${
                  displaySettings.sidebarCollapsed ? 'justify-center' : ''
                } ${
                  active
                    ? 'bg-slate-900 text-white dark:bg-slate-800 dark:text-white'
                    : 'text-slate-600 dark:text-slate-400 hover:text-slate-900 dark:hover:text-slate-200 hover:bg-slate-100 dark:hover:bg-slate-800/50'
                }`}
              >
                <Icon className="h-4 w-4 shrink-0" />
                {!displaySettings.sidebarCollapsed && <span>{item.label}</span>}
              </button>
            );
          })}
        </nav>

        <div className="p-3 border-t border-slate-200 dark:border-slate-800/90 space-y-2">
          <button
            type="button"
            onClick={() => setDisplayDrawerOpen(true)}
            title="Atur Tampilan"
            className={`w-full flex items-center gap-3 px-3 py-2 rounded-lg text-xs font-medium text-slate-700 dark:text-slate-300 hover:bg-slate-100 dark:hover:bg-slate-800/60 transition-colors whitespace-nowrap ${
              displaySettings.sidebarCollapsed ? 'justify-center' : ''
            }`}
          >
            <Palette className="h-4 w-4 shrink-0" />
            {!displaySettings.sidebarCollapsed && <span>Atur Tampilan</span>}
          </button>
          {!displaySettings.sidebarCollapsed && (
            <div className="px-3 pt-1 text-xs text-slate-500 space-y-1">
              <div className="font-medium text-slate-700 dark:text-slate-300">
                com.example.oilrpai
              </div>
              <div className="font-mono tabular-nums">minSdk 26 · targetSdk 34</div>
            </div>
          )}
        </div>
      </aside>

      {/* Mobile Drawer */}
      {mobileNavOpen && (
        <div className="fixed inset-0 z-40 md:hidden flex">
          <div
            className="fixed inset-0 bg-black/60"
            onClick={() => setMobileNavOpen(false)}
          />
          <aside className="relative z-50 w-64 bg-white dark:bg-[#0D1424] border-r border-slate-200 dark:border-slate-800 flex flex-col">
            <div className="h-16 flex items-center justify-between px-5 border-b border-slate-200 dark:border-slate-800">
              <span className="font-display text-base font-bold text-slate-900 dark:text-white whitespace-nowrap">
                OilRP Clicker Studio
              </span>
              <button
                type="button"
                onClick={() => setMobileNavOpen(false)}
                aria-label="Close navigation"
                className="p-1.5 text-slate-500 hover:text-slate-900 dark:text-slate-400 dark:hover:text-white"
              >
                <X className="h-5 w-5" />
              </button>
            </div>
            <nav className="flex-1 p-4 space-y-1">
              {NAV_ITEMS.map((item) => {
                const Icon = item.icon;
                const active = item.id === section;
                return (
                  <button
                    key={item.id}
                    type="button"
                    onClick={() => {
                      setSection(item.id);
                      setMobileNavOpen(false);
                    }}
                    className={`w-full flex items-center gap-3 px-3 py-2.5 rounded-lg text-sm font-medium transition-colors whitespace-nowrap ${
                      active
                        ? 'bg-slate-900 text-white dark:bg-slate-800 dark:text-white'
                        : 'text-slate-600 dark:text-slate-400 hover:text-slate-900 dark:hover:text-slate-200 hover:bg-slate-100 dark:hover:bg-slate-800/50'
                    }`}
                  >
                    <Icon className="h-4 w-4 shrink-0" />
                    <span>{item.label}</span>
                  </button>
                );
              })}
            </nav>
            <div className="p-4 border-t border-slate-200 dark:border-slate-800">
              <button
                type="button"
                onClick={() => {
                  setMobileNavOpen(false);
                  setDisplayDrawerOpen(true);
                }}
                className="w-full flex items-center gap-3 px-3 py-2.5 rounded-lg text-sm font-medium text-slate-700 dark:text-slate-200 bg-slate-100 dark:bg-slate-800/80 hover:bg-slate-200 dark:hover:bg-slate-800 transition-colors"
              >
                <Palette className="h-4 w-4 shrink-0" />
                <span>Atur Tampilan</span>
              </button>
            </div>
          </aside>
        </div>
      )}

      {/* Main Content Area */}
      <div className="flex-1 flex flex-col min-w-0">
        <header className="h-16 flex items-center justify-between gap-4 px-4 sm:px-8 border-b border-slate-200 dark:border-slate-800/90 bg-white dark:bg-[#0B1120] shrink-0">
          <div className="flex items-center gap-3 min-w-0">
            <button
              type="button"
              onClick={() => setMobileNavOpen(true)}
              aria-label="Open navigation"
              className="md:hidden p-2 -ml-2 rounded-lg text-slate-600 dark:text-slate-300 hover:bg-slate-100 dark:hover:bg-slate-800"
            >
              <Menu className="h-5 w-5" />
            </button>
            <div className="flex items-center gap-2 text-sm truncate">
              <span className="text-slate-500 dark:text-slate-400 hidden sm:inline">
                OilRP AI Clicker
              </span>
              <span className="text-slate-300 dark:text-slate-600 hidden sm:inline">/</span>
              <h1 className="font-display font-semibold text-slate-900 dark:text-white truncate">
                {activeNav.breadcrumb}
              </h1>
            </div>
          </div>

          <div className="flex items-center gap-2 shrink-0">
            <button
              type="button"
              onClick={() => setDisplayDrawerOpen(true)}
              className="inline-flex items-center gap-2 rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-900 px-3 py-2 text-xs font-medium text-slate-700 dark:text-slate-200 hover:bg-slate-100 dark:hover:bg-slate-800 transition-colors whitespace-nowrap shrink-0"
            >
              <Palette className="h-3.5 w-3.5" />
              <span className="hidden sm:inline">Atur Tampilan</span>
            </button>

            <button
              type="button"
              onClick={handleExportZip}
              disabled={downloading}
              className="inline-flex items-center gap-2 rounded-lg bg-emerald-600 px-4 py-2 text-xs font-semibold text-white hover:bg-emerald-500 disabled:opacity-60 transition-colors whitespace-nowrap shrink-0"
            >
              <Download className="h-3.5 w-3.5" />
              {downloading ? 'Packaging...' : 'Download Android ZIP'}
            </button>
          </div>
        </header>

        <main
          className={`flex-1 max-w-7xl w-full mx-auto ${
            displaySettings.layoutDensity === 'compact' ? 'p-3 sm:p-5' : 'p-4 sm:p-8'
          }`}
        >
          {section === 'simulator' && (
            <SimulatorView
              config={config}
              onConfigChange={setConfig}
              displaySettings={displaySettings}
              onOpenDisplaySettings={() => setDisplayDrawerOpen(true)}
            />
          )}
          {section === 'buttons' && (
            <ButtonConfigView
              config={config}
              onConfigChange={setConfig}
              displaySettings={displaySettings}
              onDisplayChange={setDisplaySettings}
            />
          )}
          {section === 'calibrator' && (
            <ScreenshotLabView
              config={config}
              onChange={setConfig}
              displaySettings={displaySettings}
            />
          )}
          {section === 'source' && (
            <AndroidSourceView config={config} displaySettings={displaySettings} />
          )}
          {section === 'build' && (
            <ApkBuildGuideView config={config} displaySettings={displaySettings} />
          )}
        </main>
      </div>

      <DisplaySettingsDrawer
        open={displayDrawerOpen}
        onClose={() => setDisplayDrawerOpen(false)}
        settings={displaySettings}
        onChange={setDisplaySettings}
      />
    </div>
  );
}
