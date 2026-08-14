import React, { useState, useCallback, useEffect } from 'react';
import { StoneSimulation } from './components/StoneSimulation';
import { ControlsOverlay } from './components/ControlsOverlay';
import { VideoModal } from './components/VideoModal';
import { SimulationConfig, VideoRecordingState, PresetTheme } from './types';

const INITIAL_CONFIG: SimulationConfig = {
  particleCount: 4500,
  stoneSize: 0.85,
  interactionMode: 'vortex',
  mouseForce: 1.8,
  mouseRadius: 18,
  noiseTurbulence: 1.2,
  flowSpeed: 1.0,
  gravityStrength: 1.0,
  dispersion: 1.0,
  colorTheme: 'volcanic_magma',
  glowIntensity: 2.2,
  rockRoughness: 0.4,
  lightingStyle: 'dramatic',
  cameraMode: 'interactive',
  bloomEnabled: true,
  soundEnabled: true,
  dustEmbers: true,
};

export default function App() {
  const [config, setConfig] = useState<SimulationConfig>(INITIAL_CONFIG);
  const [recordingState, setRecordingState] = useState<VideoRecordingState>({
    isRecording: false,
    durationSeconds: 0,
    elapsedSeconds: 0,
    recordedBlobUrl: null,
    videoBlob: null,
    autoStopDuration: null,
  });
  const [showVideoModal, setShowVideoModal] = useState(false);
  const [notification, setNotification] = useState<string | null>(null);

  const showToast = (msg: string) => {
    setNotification(msg);
    setTimeout(() => {
      setNotification((prev) => (prev === msg ? null : prev));
    }, 3000);
  };

  const handleStartRecording = useCallback((duration: number | null) => {
    setRecordingState({
      isRecording: true,
      durationSeconds: duration || 0,
      elapsedSeconds: 0,
      recordedBlobUrl: null,
      videoBlob: null,
      autoStopDuration: duration,
    });
    showToast(duration ? `开始录制 ${duration} 秒 TD 视频...` : '开始自由录制视频...');
  }, []);

  const handleStopRecording = useCallback(() => {
    setRecordingState((prev) => ({
      ...prev,
      isRecording: false,
    }));
  }, []);

  const handleRecordingComplete = useCallback((blob: Blob, url: string) => {
    setRecordingState((prev) => ({
      ...prev,
      isRecording: false,
      videoBlob: blob,
      recordedBlobUrl: url,
    }));
    setShowVideoModal(true);
    showToast('视频生成完成！已就绪可预览与下载');
  }, []);

  const handleRecordingProgress = useCallback((elapsed: number) => {
    setRecordingState((prev) => ({
      ...prev,
      elapsedSeconds: elapsed,
    }));
  }, []);

  const handleTakeSnapshot = useCallback(() => {
    const canvas = document.getElementById('stone-webgl-canvas') as HTMLCanvasElement;
    if (!canvas) return;

    try {
      const dataUrl = canvas.toDataURL('image/png');
      const a = document.createElement('a');
      a.href = dataUrl;
      a.download = `stone-particles-snapshot-${Date.now()}.png`;
      document.body.appendChild(a);
      a.click();
      document.body.removeChild(a);
      showToast('高清 4K 截图已保存并下载');
    } catch {
      showToast('截图捕获失败');
    }
  }, []);

  // Keyboard shortcut helpers
  useEffect(() => {
    const handleKeyDown = (e: KeyboardEvent) => {
      // Don't trigger if typing in inputs
      if (['INPUT', 'TEXTAREA'].includes((e.target as HTMLElement)?.tagName)) return;

      if (e.code === 'Space') {
        e.preventDefault();
        if (recordingState.isRecording) {
          handleStopRecording();
        } else {
          handleStartRecording(5);
        }
      } else if (e.key === 's' || e.key === 'S') {
        handleTakeSnapshot();
      } else if (e.key === 'c' || e.key === 'C') {
        setConfig((c) => {
          const modes: SimulationConfig['cameraMode'][] = ['interactive', 'cinematic_orbit', 'macro_zoom', 'top_down'];
          const nextIdx = (modes.indexOf(c.cameraMode) + 1) % modes.length;
          return { ...c, cameraMode: modes[nextIdx] };
        });
      } else if (e.key === 't' || e.key === 'T') {
        setConfig((c) => {
          const themes: PresetTheme[] = [
            'volcanic_magma',
            'ancient_obsidian',
            'celestial_meteor',
            'emerald_crystal',
            'desert_sandstone',
            'touchdesigner_neon',
          ];
          const nextIdx = (themes.indexOf(c.colorTheme) + 1) % themes.length;
          return { ...c, colorTheme: themes[nextIdx] };
        });
      }
    };

    window.addEventListener('keydown', handleKeyDown);
    return () => window.removeEventListener('keydown', handleKeyDown);
  }, [recordingState.isRecording, handleStartRecording, handleStopRecording, handleTakeSnapshot]);

  return (
    <main className="relative w-screen h-screen overflow-hidden bg-black text-white font-sans">
      {/* 3D WebGL Canvas Engine */}
      <StoneSimulation
        config={config}
        recordingState={recordingState}
        onRecordingComplete={handleRecordingComplete}
        onRecordingProgress={handleRecordingProgress}
        onAutoRecordStop={handleStopRecording}
      />

      {/* Floating UI Overlays */}
      <ControlsOverlay
        config={config}
        onChangeConfig={setConfig}
        recordingState={recordingState}
        onStartRecording={handleStartRecording}
        onStopRecording={handleStopRecording}
        onTakeSnapshot={handleTakeSnapshot}
      />

      {/* Video Preview & Download Modal */}
      {showVideoModal && (
        <VideoModal
          videoUrl={recordingState.recordedBlobUrl}
          videoBlob={recordingState.videoBlob}
          onClose={() => setShowVideoModal(false)}
          onRecordAgain={() => handleStartRecording(5)}
        />
      )}

      {/* Toast Notification */}
      {notification && (
        <div className="fixed top-20 left-1/2 -translate-x-1/2 z-50 px-4 py-2 bg-neutral-900/90 text-neutral-100 border border-white/15 rounded-full shadow-2xl backdrop-blur-md text-xs font-mono flex items-center gap-2 animate-in fade-in slide-in-from-top-2 duration-200">
          <span className="w-1.5 h-1.5 rounded-full bg-orange-400" />
          <span>{notification}</span>
        </div>
      )}
    </main>
  );
}
