import React, { useState } from 'react';
import { Copy, Check, Download } from 'lucide-react';
import { AnalyzerConfig, DisplaySettings } from '../types/vision';
import { downloadAndroidProjectZip } from '../engine/androidProjectGenerator';

interface ApkBuildGuideViewProps {
  config: AnalyzerConfig;
  displaySettings: DisplaySettings;
}

const GRADLE_CMD = 'gradle assembleDebug';
const ADB_INSTALL_CMD = 'adb install -r app/build/outputs/apk/debug/app-debug.apk';

export const ApkBuildGuideView: React.FC<ApkBuildGuideViewProps> = ({
  config,
  displaySettings,
}) => {
  const [copiedKey, setCopiedKey] = useState<string | null>(null);
  const [downloading, setDownloading] = useState(false);

  const copyText = async (key: string, value: string) => {
    await navigator.clipboard.writeText(value);
    setCopiedKey(key);
    setTimeout(() => setCopiedKey(null), 1600);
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
    <div className={`max-w-4xl ${displaySettings.layoutDensity === 'compact' ? 'space-y-5' : 'space-y-8'}`}>
      <div className="border-b border-slate-200 dark:border-slate-800 pb-6">
        <h2 className="text-xl font-semibold text-slate-900 dark:text-slate-100">
          Building the APK Directly from an Android Phone
        </h2>
        <p className="mt-2 text-sm text-slate-600 dark:text-slate-400 leading-relaxed max-w-2xl">
          Because this web studio runs inside a browser sandbox without an Android SDK compiler, it cannot generate a signed binary .apk file directly. Use either of the Android-only methods below to compile and install the APK without a PC.
        </p>
        <div className="mt-4">
          <button
            type="button"
            onClick={handleDownload}
            disabled={downloading}
            className="inline-flex items-center gap-2 rounded-lg bg-emerald-600 px-4 py-2 text-xs font-semibold text-white hover:bg-emerald-500 disabled:opacity-60 transition-colors whitespace-nowrap shrink-0"
          >
            <Download className="h-3.5 w-3.5" />
            {downloading ? 'Packaging ZIP...' : 'Download Android Project ZIP'}
          </button>
        </div>
      </div>

      <div className="space-y-6">
        <section className="rounded-xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900/60 p-6 space-y-3">
          <h3 className="text-base font-semibold text-slate-900 dark:text-slate-100">
            01. Build on Phone via GitHub Actions (No PC Required)
          </h3>
          <ol className="list-decimal list-inside space-y-2 text-sm text-slate-700 dark:text-slate-300 leading-relaxed">
            <li>
              Tap <span className="font-medium text-slate-900 dark:text-white">Download Android Project ZIP</span> above and extract it in your Android Files app.
            </li>
            <li>
              Open <span className="font-mono text-slate-900 dark:text-slate-200">github.com</span> in Chrome on your phone, create a new repository, and upload the extracted folders (including <span className="font-mono text-slate-900 dark:text-slate-200">.github/workflows/build-apk.yml</span>).
            </li>
            <li>
              Open the <span className="font-medium text-slate-900 dark:text-white">Actions</span> tab, tap <span className="font-mono text-slate-900 dark:text-slate-200">Build OilRP AI Clicker APK</span>, and tap <span className="font-medium text-slate-900 dark:text-white">Run workflow</span>.
            </li>
            <li>
              When the job finishes (~2 minutes), download the <span className="font-mono text-slate-900 dark:text-slate-200">OilRP-AI-Clicker-debug-apk</span> artifact ZIP, extract <span className="font-mono text-slate-900 dark:text-slate-200">app-debug.apk</span>, and tap it to install on your Android device.
            </li>
          </ol>
        </section>

        <section className="rounded-xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900/60 p-6 space-y-6">
          <div>
            <h3 className="text-base font-semibold text-slate-900 dark:text-slate-100">
              02. Importing and Building on Android with AndroidIDE
            </h3>
            <p className="mt-1 text-sm text-slate-600 dark:text-slate-400 leading-relaxed">
              Follow these steps to open the exported Gradle project directly inside AndroidIDE on your Android device and compile an installable APK without a PC.
            </p>
          </div>

          <div className="border-t border-slate-200 dark:border-slate-800 pt-4 space-y-2.5">
            <h4 className="text-xs font-semibold text-slate-800 dark:text-slate-200">
              Step-by-Step Import Workflow
            </h4>
            <ol className="list-decimal list-inside space-y-2 text-sm text-slate-700 dark:text-slate-300 leading-relaxed">
              <li>
                Tap <span className="font-medium text-slate-900 dark:text-white">Download Android Project ZIP</span> above and extract <span className="font-mono text-slate-900 dark:text-slate-200">OilRP-AI-Clicker-Android.zip</span> into internal storage (recommended: <span className="font-mono text-slate-900 dark:text-slate-200">/storage/emulated/0/AndroidIDEProjects/OilRPAIClicker</span>). Ensure files are not nested inside an extra duplicate folder.
              </li>
              <li>
                Open <span className="font-medium text-slate-900 dark:text-white">AndroidIDE</span>, grant <span className="font-mono text-slate-900 dark:text-slate-200">All Files Access</span> permission, and confirm the Android SDK and JDK 17 environment has been initialized via AndroidIDE terminal (<span className="font-mono text-slate-900 dark:text-slate-200">idesetup</span>).
              </li>
              <li>
                On the AndroidIDE start screen, choose <span className="font-medium text-slate-900 dark:text-white">Open existing project</span>, browse to your extracted <span className="font-mono text-slate-900 dark:text-slate-200">OilRPAIClicker</span> directory, and tap <span className="font-medium text-slate-900 dark:text-white">Select folder</span>.
              </li>
            </ol>
          </div>

          <div className="border-t border-slate-200 dark:border-slate-800 pt-4 space-y-2.5">
            <h4 className="text-xs font-semibold text-slate-800 dark:text-slate-200">
              Verified Root Project Structure
            </h4>
            <p className="text-xs text-slate-600 dark:text-slate-400">
              Select the directory that directly contains <span className="font-mono text-slate-900 dark:text-slate-200">settings.gradle.kts</span> at its root:
            </p>
            <pre className="rounded-lg border border-slate-800 bg-[#0D1117] dark:bg-[#060911] p-4 text-xs font-mono text-slate-300 leading-relaxed overflow-x-auto">
{`OilRPAIClicker/
├── settings.gradle.kts
├── build.gradle.kts
├── gradle.properties
├── gradle/wrapper/gradle-wrapper.properties
└── app/
    ├── build.gradle.kts
    ├── proguard-rules.pro
    └── src/main/
        ├── AndroidManifest.xml
        ├── res/
        │   ├── values/strings.xml
        │   └── xml/accessibility_service_config.xml
        └── java/com/example/oilrpai/
            ├── MainActivity.kt
            ├── OilOverlayService.kt
            ├── OilClickerAccessibilityService.kt
            └── OilVisionAnalyzer.kt`}
            </pre>
          </div>

          <div className="border-t border-slate-200 dark:border-slate-800 pt-4 space-y-2.5">
            <h4 className="text-xs font-semibold text-slate-800 dark:text-slate-200">
              Dependency Sync Requirements
            </h4>
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4 text-xs text-slate-700 dark:text-slate-300">
              <div className="space-y-1">
                <div className="font-medium text-slate-900 dark:text-slate-100">Toolchain & SDK Versions</div>
                <p className="text-slate-600 dark:text-slate-400 leading-relaxed font-mono">
                  Gradle 8.7 · AGP 8.5.2 · Kotlin 1.9.24 · JDK 17 · compileSdk 34 · minSdk 26
                </p>
              </div>
              <div className="space-y-1">
                <div className="font-medium text-slate-900 dark:text-slate-100">Network & Maven Repositories</div>
                <p className="text-slate-600 dark:text-slate-400 leading-relaxed">
                  First-time Gradle Sync requires active internet access to download <span className="font-mono text-slate-900 dark:text-slate-200">androidx.core:core-ktx</span>, <span className="font-mono text-slate-900 dark:text-slate-200">appcompat</span>, and <span className="font-mono text-slate-900 dark:text-slate-200">material:1.12.0</span> from Google Maven and Maven Central.
                </p>
              </div>
            </div>
          </div>

          <div className="border-t border-slate-200 dark:border-slate-800 pt-4 space-y-3">
            <h4 className="text-xs font-semibold text-slate-800 dark:text-slate-200">
              How to Trigger the APK Build
            </h4>
            <ol className="list-decimal list-inside space-y-1.5 text-sm text-slate-700 dark:text-slate-300 leading-relaxed">
              <li>
                Wait for the bottom Gradle Sync status bar in AndroidIDE to complete without errors.
              </li>
              <li>
                Tap the <span className="font-medium text-slate-900 dark:text-white">Run / Play</span> button in the top toolbar to compile and prompt APK installation directly on your device, or open the built-in AndroidIDE terminal and run:
              </li>
            </ol>
            <div className="flex items-center justify-between gap-3 rounded-lg border border-slate-800 bg-[#0D1117] dark:bg-[#060911] px-4 py-3">
              <code className="text-xs font-mono text-slate-200 overflow-x-auto">
                {GRADLE_CMD}
              </code>
              <button
                type="button"
                onClick={() => copyText('androidide-gradle', GRADLE_CMD)}
                className="inline-flex items-center gap-1.5 text-xs text-slate-400 hover:text-white whitespace-nowrap shrink-0"
              >
                {copiedKey === 'androidide-gradle' ? <Check className="h-3.5 w-3.5 text-emerald-400" /> : <Copy className="h-3.5 w-3.5" />}
                {copiedKey === 'androidide-gradle' ? 'Copied' : 'Copy'}
              </button>
            </div>
            <p className="text-xs text-slate-500 dark:text-slate-400">
              Once finished, install the generated APK from <span className="font-mono text-slate-800 dark:text-slate-200">app/build/outputs/apk/debug/app-debug.apk</span>.
            </p>
          </div>
        </section>

        <section className="rounded-xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900/60 p-6 space-y-4">
          <h3 className="text-base font-semibold text-slate-900 dark:text-slate-100">
            03. Optional PC Build (Android Studio / Gradle CLI)
          </h3>
          <p className="text-sm text-slate-600 dark:text-slate-400 leading-relaxed">
            If you transfer the ZIP to a computer with Android Studio or Gradle 8.7 + JDK 17 installed:
          </p>

          <div className="space-y-3">
            <div className="flex items-center justify-between gap-3 rounded-lg border border-slate-800 bg-[#0D1117] dark:bg-[#060911] px-4 py-3">
              <code className="text-xs font-mono text-slate-200 overflow-x-auto">
                {GRADLE_CMD}
              </code>
              <button
                type="button"
                onClick={() => copyText('gradle', GRADLE_CMD)}
                className="inline-flex items-center gap-1.5 text-xs text-slate-400 hover:text-white whitespace-nowrap shrink-0"
              >
                {copiedKey === 'gradle' ? <Check className="h-3.5 w-3.5 text-emerald-400" /> : <Copy className="h-3.5 w-3.5" />}
                {copiedKey === 'gradle' ? 'Copied' : 'Copy'}
              </button>
            </div>

            <div className="flex items-center justify-between gap-3 rounded-lg border border-slate-800 bg-[#0D1117] dark:bg-[#060911] px-4 py-3">
              <code className="text-xs font-mono text-slate-200 overflow-x-auto">
                {ADB_INSTALL_CMD}
              </code>
              <button
                type="button"
                onClick={() => copyText('adb', ADB_INSTALL_CMD)}
                className="inline-flex items-center gap-1.5 text-xs text-slate-400 hover:text-white whitespace-nowrap shrink-0"
              >
                {copiedKey === 'adb' ? <Check className="h-3.5 w-3.5 text-emerald-400" /> : <Copy className="h-3.5 w-3.5" />}
                {copiedKey === 'adb' ? 'Copied' : 'Copy'}
              </button>
            </div>
          </div>
        </section>

        <section className="rounded-xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900/60 p-6 space-y-3">
          <h3 className="text-base font-semibold text-slate-900 dark:text-slate-100">
            04. Required Android Permissions After Installing APK
          </h3>
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4 pt-1 text-sm text-slate-700 dark:text-slate-300">
            <div className="border-t border-slate-200 dark:border-slate-800 pt-3">
              <div className="font-medium text-slate-900 dark:text-slate-100">Accessibility Service</div>
              <p className="mt-1 text-xs text-slate-600 dark:text-slate-400 leading-relaxed">
                Tap "1. Aktifkan Accessibility Service" in MainActivity, open Installed Apps (on Android 13+ allow Restricted Settings in App Info if needed), and turn on OilRP AI Clicker.
              </p>
            </div>
            <div className="border-t border-slate-200 dark:border-slate-800 pt-3">
              <div className="font-medium text-slate-900 dark:text-slate-100">Floating Overlay & Screen Capture</div>
              <p className="mt-1 text-xs text-slate-600 dark:text-slate-400 leading-relaxed">
                Tap "2. Izinkan Tampilan Mengambang" to allow the draggable floating controller, then tap "3. Mulai Analisis Layar" to grant MediaProjection capture.
              </p>
            </div>
          </div>
        </section>
      </div>
    </div>
  );
};
