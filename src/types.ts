export type PresetTheme = 
  | 'volcanic_magma'
  | 'ancient_obsidian'
  | 'celestial_meteor'
  | 'emerald_crystal'
  | 'desert_sandstone'
  | 'touchdesigner_neon';

export type InteractionMode = 
  | 'vortex'
  | 'attract'
  | 'repel'
  | 'wave'
  | 'spiral'
  | 'fluid_noise';

export type CameraMode = 
  | 'interactive'
  | 'cinematic_orbit'
  | 'macro_zoom'
  | 'top_down';

export interface SimulationConfig {
  particleCount: number;
  stoneSize: number;
  interactionMode: InteractionMode;
  mouseForce: number;
  mouseRadius: number;
  noiseTurbulence: number;
  flowSpeed: number;
  gravityStrength: number;
  dispersion: number;
  colorTheme: PresetTheme;
  glowIntensity: number;
  rockRoughness: number;
  lightingStyle: 'dramatic' | 'studio' | 'neon' | 'sunset';
  cameraMode: CameraMode;
  bloomEnabled: boolean;
  soundEnabled: boolean;
  dustEmbers: boolean;
}

export interface VideoRecordingState {
  isRecording: boolean;
  durationSeconds: number;
  elapsedSeconds: number;
  recordedBlobUrl: string | null;
  videoBlob: Blob | null;
  autoStopDuration: number | null; // null for manual stop, or 5, 10, 15 seconds
}
