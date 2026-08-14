import React, { useState } from 'react';
import { 
  SimulationConfig, 
  PresetTheme, 
  InteractionMode, 
  CameraMode, 
  VideoRecordingState 
} from '../types';
import { THEME_CONFIGS } from '../utils/rockGeometry';
import { 
  Video, 
  Square, 
  Camera, 
  Sliders, 
  Volume2, 
  VolumeX, 
  Sparkles, 
  RotateCw, 
  Maximize2, 
  Minimize2, 
  Eye, 
  EyeOff,
  Radio,
  Flame,
  Layers,
  Compass,
  Play
} from 'lucide-react';

interface ControlsOverlayProps {
  config: SimulationConfig;
  onChangeConfig: (updater: (prev: SimulationConfig) => SimulationConfig) => void;
  recordingState: VideoRecordingState;
  onStartRecording: (duration: number | null) => void;
  onStopRecording: () => void;
  onTakeSnapshot: () => void;
}

const INTERACTION_MODES: { id: InteractionMode; label: string; icon: string; desc: string }[] = [
  { id: 'vortex', label: '漩涡旋风', icon: '🌀', desc: '随鼠标产生高能旋转引力涡流' },
  { id: 'attract', label: '磁力聚拢', icon: '🧲', desc: '向鼠标光标强力汇聚' },
  { id: 'repel', label: '冲击排斥', icon: '💥', desc: '将周围石块强力震散爆发' },
  { id: 'wave', label: '涟漪波动', icon: '🌊', desc: '产生类似石入水中的环形冲击波' },
  { id: 'spiral', label: '双螺旋', icon: '🌪️', desc: '沿光标轨迹形成螺旋立体风暴' },
  { id: 'fluid_noise', label: 'TD流体噪波', icon: '🧪', desc: 'TouchDesigner经典Curl流体场' },
];

const CAMERA_MODES: { id: CameraMode; label: string; icon: string }[] = [
  { id: 'interactive', label: '交互跟随', icon: '🎯' },
  { id: 'cinematic_orbit', label: '360°电影环绕', icon: '🎬' },
  { id: 'macro_zoom', label: '微观特写', icon: '🔍' },
  { id: 'top_down', label: '俯视全景', icon: '🪐' },
];

export const ControlsOverlay: React.FC<ControlsOverlayProps> = ({
  config,
  onChangeConfig,
  recordingState,
  onStartRecording,
  onStopRecording,
  onTakeSnapshot,
}) => {
  const [isUiVisible, setIsUiVisible] = useState(true);
  const [activeTab, setActiveTab] = useState<'themes' | 'physics' | 'camera'>('themes');
  const [selectedDuration, setSelectedDuration] = useState<number | null>(5); // default 5s clip

  const currentTheme = THEME_CONFIGS[config.colorTheme] || THEME_CONFIGS.volcanic_magma;

  return (
    <div className="pointer-events-none absolute inset-0 flex flex-col justify-between p-4 md:p-6 select-none">
      {/* Top Header Bar */}
      <header className="flex items-center justify-between w-full">
        {/* Title Badge */}
        <div className="pointer-events-auto flex items-center gap-3 bg-neutral-950/80 backdrop-blur-md px-4 py-2.5 rounded-2xl border border-white/10 shadow-2xl">
          <div className="relative flex items-center justify-center w-8 h-8 rounded-xl bg-gradient-to-br from-amber-500/20 to-orange-600/30 border border-orange-500/30 text-orange-400">
            <Flame className="w-4 h-4 animate-pulse" />
          </div>
          <div>
            <h1 className="text-sm font-semibold text-white tracking-wider flex items-center gap-2">
              3D 石头粒子 TD 效果
              <span className="text-[10px] uppercase font-mono px-1.5 py-0.5 rounded bg-orange-500/20 text-orange-400 border border-orange-500/30">
                TouchDesigner Engine
              </span>
            </h1>
            <p className="text-xs text-neutral-400 font-mono">
              跟随鼠标动态交互 · 实时物理动力学 · 视频渲染输出
            </p>
          </div>
        </div>

        {/* Action Controls (Record Video & UI Toggle) */}
        <div className="pointer-events-auto flex items-center gap-2">
          {/* Audio toggle */}
          <button
            id="toggle-audio-btn"
            onClick={() => onChangeConfig(c => ({ ...c, soundEnabled: !c.soundEnabled }))}
            className={`p-2.5 rounded-xl border backdrop-blur-md transition-all ${
              config.soundEnabled 
                ? 'bg-neutral-900/80 border-white/20 text-orange-400 hover:bg-neutral-800' 
                : 'bg-neutral-950/60 border-white/5 text-neutral-500 hover:text-neutral-300'
            }`}
            title={config.soundEnabled ? '音效已开启' : '音效已静音'}
          >
            {config.soundEnabled ? <Volume2 className="w-4 h-4" /> : <VolumeX className="w-4 h-4" />}
          </button>

          {/* Snapshot Button */}
          <button
            id="take-snapshot-btn"
            onClick={onTakeSnapshot}
            className="p-2.5 rounded-xl bg-neutral-900/80 hover:bg-neutral-800 border border-white/10 text-white backdrop-blur-md transition-all flex items-center gap-1.5 text-xs font-medium"
            title="拍摄高清 4K 截图"
          >
            <Camera className="w-4 h-4 text-cyan-400" />
            <span className="hidden sm:inline">截图</span>
          </button>

          {/* Record Video Button */}
          {recordingState.isRecording ? (
            <button
              id="stop-recording-btn"
              onClick={onStopRecording}
              className="px-4 py-2.5 rounded-xl bg-red-600 hover:bg-red-500 text-white font-medium text-xs flex items-center gap-2 shadow-lg shadow-red-600/40 animate-pulse transition-all"
            >
              <Square className="w-4 h-4 fill-white" />
              <span>停止录制 ({recordingState.elapsedSeconds.toFixed(1)}s{recordingState.autoStopDuration ? ` / ${recordingState.autoStopDuration}s` : ''})</span>
            </button>
          ) : (
            <div className="flex items-center bg-neutral-900/80 border border-white/10 rounded-xl p-1 backdrop-blur-md">
              <div className="flex items-center gap-1 px-1 text-[11px] text-neutral-400">
                {[5, 10, null].map((dur) => (
                  <button
                    key={dur === null ? 'manual' : dur}
                    onClick={() => setSelectedDuration(dur)}
                    className={`px-2 py-1 rounded-lg text-xs font-mono transition-all ${
                      selectedDuration === dur
                        ? 'bg-orange-500/20 text-orange-300 border border-orange-500/40'
                        : 'text-neutral-400 hover:text-white'
                    }`}
                  >
                    {dur ? `${dur}s` : '自由'}
                  </button>
                ))}
              </div>
              <button
                id="start-recording-btn"
                onClick={() => onStartRecording(selectedDuration)}
                className="px-3.5 py-1.5 rounded-lg bg-gradient-to-r from-red-600 to-orange-600 hover:from-red-500 hover:to-orange-500 text-white font-medium text-xs flex items-center gap-1.5 shadow-md shadow-red-600/30 transition-all cursor-pointer"
              >
                <div className="w-2 h-2 rounded-full bg-white animate-ping" />
                <Video className="w-3.5 h-3.5" />
                <span>生成视频</span>
              </button>
            </div>
          )}

          {/* UI Toggle */}
          <button
            id="toggle-ui-btn"
            onClick={() => setIsUiVisible(!isUiVisible)}
            className="p-2.5 rounded-xl bg-neutral-900/80 hover:bg-neutral-800 border border-white/10 text-neutral-300 backdrop-blur-md transition-all"
            title={isUiVisible ? '隐藏操作面板' : '显示操作面板'}
          >
            {isUiVisible ? <EyeOff className="w-4 h-4" /> : <Eye className="w-4 h-4" />}
          </button>
        </div>
      </header>

      {/* Mouse Interaction Hint in the center when idle */}
      {!recordingState.isRecording && (
        <div className="self-center text-center opacity-60 hover:opacity-100 transition-opacity pointer-events-none mt-auto mb-20 md:mb-24">
          <div className="inline-flex items-center gap-2 px-3 py-1.5 rounded-full bg-neutral-950/60 border border-white/10 backdrop-blur-md text-xs text-neutral-300">
            <span className="w-2 h-2 rounded-full bg-orange-400 animate-ping" />
            <span>移动鼠标操控石头粒子风暴 · 点击产生冲击波 · 滚轮或切换镜头</span>
          </div>
        </div>
      )}

      {/* Bottom Floating Control Dock */}
      {isUiVisible && (
        <div className="pointer-events-auto w-full max-w-5xl mx-auto flex flex-col gap-2.5">
          {/* Interaction Mode Pill Bar */}
          <div className="flex items-center justify-between gap-1.5 p-1.5 bg-neutral-950/80 backdrop-blur-xl border border-white/10 rounded-2xl overflow-x-auto shadow-2xl scrollbar-none">
            <div className="flex items-center gap-1.5 min-w-max">
              {INTERACTION_MODES.map((mode) => (
                <button
                  key={mode.id}
                  id={`mode-${mode.id}-btn`}
                  onClick={() => onChangeConfig(c => ({ ...c, interactionMode: mode.id }))}
                  className={`px-3 py-2 rounded-xl text-xs font-medium flex items-center gap-1.5 transition-all whitespace-nowrap ${
                    config.interactionMode === mode.id
                      ? 'bg-gradient-to-r from-orange-500/30 to-amber-500/20 text-orange-200 border border-orange-500/40 shadow-inner'
                      : 'text-neutral-400 hover:text-neutral-200 hover:bg-white/5 border border-transparent'
                  }`}
                  title={mode.desc}
                >
                  <span className="text-sm">{mode.icon}</span>
                  <span>{mode.label}</span>
                </button>
              ))}
            </div>

            <div className="h-6 w-px bg-white/10 mx-1 hidden md:block" />

            {/* Quick Camera Switchers */}
            <div className="flex items-center gap-1 min-w-max">
              {CAMERA_MODES.map((cam) => (
                <button
                  key={cam.id}
                  id={`cam-${cam.id}-btn`}
                  onClick={() => onChangeConfig(c => ({ ...c, cameraMode: cam.id }))}
                  className={`px-2.5 py-1.5 rounded-lg text-xs font-medium flex items-center gap-1 transition-all whitespace-nowrap ${
                    config.cameraMode === cam.id
                      ? 'bg-white/15 text-white border border-white/20'
                      : 'text-neutral-400 hover:text-neutral-200 hover:bg-white/5'
                  }`}
                >
                  <span>{cam.icon}</span>
                  <span className="hidden sm:inline">{cam.label}</span>
                </button>
              ))}
            </div>
          </div>

          {/* Sub-panel (Themes, Physics parameters, Sliders) */}
          <div className="p-4 bg-neutral-950/85 backdrop-blur-xl border border-white/10 rounded-2xl shadow-2xl grid grid-cols-1 md:grid-cols-3 gap-4 text-xs">
            {/* Theme Selector */}
            <div className="flex flex-col gap-2">
              <div className="flex items-center justify-between text-neutral-400 font-medium">
                <span className="flex items-center gap-1.5 text-neutral-200">
                  <Sparkles className="w-3.5 h-3.5 text-orange-400" />
                  石头材质预设
                </span>
                <span className="text-[11px] text-neutral-500 font-mono">{currentTheme.name}</span>
              </div>
              <div className="grid grid-cols-3 gap-1.5">
                {Object.entries(THEME_CONFIGS).map(([key, item]) => (
                  <button
                    key={key}
                    id={`theme-${key}-btn`}
                    onClick={() => onChangeConfig(c => ({ ...c, colorTheme: key as PresetTheme }))}
                    className={`p-2 rounded-xl border text-left flex flex-col gap-1 transition-all ${
                      config.colorTheme === key
                        ? 'border-orange-500/50 bg-orange-500/10 text-orange-300'
                        : 'border-white/5 bg-white/[0.02] text-neutral-400 hover:border-white/15 hover:text-neutral-200'
                    }`}
                  >
                    <div className="flex items-center gap-1">
                      <div 
                        className="w-2.5 h-2.5 rounded-full" 
                        style={{ backgroundColor: item.emissivePalette[0] }} 
                      />
                      <span className="font-medium text-[11px] truncate">{item.name.split('/')[0]}</span>
                    </div>
                  </button>
                ))}
              </div>
            </div>

            {/* Physics & Force Adjusters */}
            <div className="flex flex-col gap-3">
              <div className="flex items-center justify-between text-neutral-200 font-medium">
                <span className="flex items-center gap-1.5">
                  <Sliders className="w-3.5 h-3.5 text-amber-400" />
                  物理与动力学
                </span>
                <span className="text-[11px] text-neutral-400 font-mono">{config.particleCount} 颗粒</span>
              </div>

              {/* Particle Count Slider */}
              <div className="space-y-1">
                <div className="flex justify-between text-[11px] text-neutral-400">
                  <span>粒子密度</span>
                  <span>{config.particleCount}</span>
                </div>
                <input
                  id="particle-count-slider"
                  type="range"
                  min="2000"
                  max="12000"
                  step="1000"
                  value={config.particleCount}
                  onChange={(e) => onChangeConfig(c => ({ ...c, particleCount: Number(e.target.value) }))}
                  className="w-full h-1.5 bg-neutral-800 rounded-lg appearance-none cursor-pointer accent-orange-500"
                />
              </div>

              {/* Mouse Force Slider */}
              <div className="space-y-1">
                <div className="flex justify-between text-[11px] text-neutral-400">
                  <span>鼠标引力强度</span>
                  <span>{config.mouseForce.toFixed(1)}x</span>
                </div>
                <input
                  id="mouse-force-slider"
                  type="range"
                  min="0.5"
                  max="4.0"
                  step="0.1"
                  value={config.mouseForce}
                  onChange={(e) => onChangeConfig(c => ({ ...c, mouseForce: Number(e.target.value) }))}
                  className="w-full h-1.5 bg-neutral-800 rounded-lg appearance-none cursor-pointer accent-orange-500"
                />
              </div>
            </div>

            {/* TouchDesigner Noise & Appearance */}
            <div className="flex flex-col gap-3">
              <div className="flex items-center justify-between text-neutral-200 font-medium">
                <span className="flex items-center gap-1.5">
                  <Compass className="w-3.5 h-3.5 text-cyan-400" />
                  TD 噪波与流速
                </span>
                <span className="text-[11px] text-neutral-400 font-mono">Curl 3D Noise</span>
              </div>

              {/* Turbulence Slider */}
              <div className="space-y-1">
                <div className="flex justify-between text-[11px] text-neutral-400">
                  <span>流体扰动 (Curl Turbulence)</span>
                  <span>{config.noiseTurbulence.toFixed(1)}</span>
                </div>
                <input
                  id="noise-turbulence-slider"
                  type="range"
                  min="0.0"
                  max="3.0"
                  step="0.1"
                  value={config.noiseTurbulence}
                  onChange={(e) => onChangeConfig(c => ({ ...c, noiseTurbulence: Number(e.target.value) }))}
                  className="w-full h-1.5 bg-neutral-800 rounded-lg appearance-none cursor-pointer accent-cyan-500"
                />
              </div>

              {/* Flow Speed Slider */}
              <div className="space-y-1">
                <div className="flex justify-between text-[11px] text-neutral-400">
                  <span>流动速度</span>
                  <span>{config.flowSpeed.toFixed(1)}x</span>
                </div>
                <input
                  id="flow-speed-slider"
                  type="range"
                  min="0.2"
                  max="2.5"
                  step="0.1"
                  value={config.flowSpeed}
                  onChange={(e) => onChangeConfig(c => ({ ...c, flowSpeed: Number(e.target.value) }))}
                  className="w-full h-1.5 bg-neutral-800 rounded-lg appearance-none cursor-pointer accent-cyan-500"
                />
              </div>
            </div>
          </div>
        </div>
      )}
    </div>
  );
};
