import * as THREE from 'three';

/**
 * Generates an organic, faceted 3D stone/rock geometry with jagged surface details.
 */
export function createProceduralRockGeometry(subdivisions = 1, roughness = 0.35, seed = 42): THREE.BufferGeometry {
  // Use Dodecahedron or Icosahedron as base
  const geometry = new THREE.DodecahedronGeometry(1, subdivisions);
  const positionAttribute = geometry.attributes.position;
  const vertex = new THREE.Vector3();

  // Pseudo-random pseudo-deterministic offset based on vertex position
  for (let i = 0; i < positionAttribute.count; i++) {
    vertex.fromBufferAttribute(positionAttribute, i);
    
    // Calculate noise factor based on angles
    const angleX = Math.sin(vertex.x * 3.5 + seed) * Math.cos(vertex.y * 2.8 + seed);
    const angleY = Math.cos(vertex.y * 3.2 - seed) * Math.sin(vertex.z * 3.1 + seed);
    const angleZ = Math.sin(vertex.z * 2.7 + seed * 0.5) * Math.cos(vertex.x * 2.4);

    const displacement = 1 + (angleX + angleY + angleZ) * (roughness * 0.33);
    
    // Elongate slightly along a random axis for asymmetric asteroid/rock feel
    const stretchX = 1 + Math.sin(seed * 1.7) * 0.25;
    const stretchY = 1 + Math.cos(seed * 2.3) * 0.2;
    const stretchZ = 1 + Math.sin(seed * 3.1) * 0.25;

    vertex.x *= displacement * stretchX;
    vertex.y *= displacement * stretchY;
    vertex.z *= displacement * stretchZ;

    positionAttribute.setXYZ(i, vertex.x, vertex.y, vertex.z);
  }

  // Make flat faceted normals for that crisp low-poly rock shard look
  geometry.computeVertexNormals();
  return geometry;
}

export interface ThemeColors {
  name: string;
  description: string;
  palette: string[];
  emissivePalette: string[];
  background: string;
  fogColor: string;
  lightPrimary: string;
  lightSecondary: string;
  roughness: number;
  metalness: number;
}

export const THEME_CONFIGS: Record<string, ThemeColors> = {
  volcanic_magma: {
    name: '火山玄武岩 / Volcanic Magma',
    description: '深黑玄武岩伴随赤红熔岩裂隙与烈焰粒子流',
    palette: ['#1c1917', '#292524', '#44403c', '#78350f', '#991b1b'],
    emissivePalette: ['#ff2a00', '#ff5500', '#ff8800', '#ffaa00'],
    background: '#090505',
    fogColor: '#120707',
    lightPrimary: '#ff6622',
    lightSecondary: '#ff2200',
    roughness: 0.85,
    metalness: 0.2,
  },
  ancient_obsidian: {
    name: '远古黑曜石 / Ancient Obsidian',
    description: '深邃高光黑曜石与神秘青金石光泽',
    palette: ['#0f172a', '#1e293b', '#334155', '#1e1b4b', '#020617'],
    emissivePalette: ['#38bdf8', '#818cf8', '#6366f1', '#0284c7'],
    background: '#030712',
    fogColor: '#080d1a',
    lightPrimary: '#60a5fa',
    lightSecondary: '#a78bfa',
    roughness: 0.3,
    metalness: 0.75,
  },
  celestial_meteor: {
    name: '深空星陨 / Celestial Meteor',
    description: '星际陨石碎片与引力波蓝紫星尘',
    palette: ['#18181b', '#27272a', '#3f3f46', '#2e1065', '#581c87'],
    emissivePalette: ['#c084fc', '#e879f9', '#38bdf8', '#f43f5e'],
    background: '#04020a',
    fogColor: '#0a0518',
    lightPrimary: '#c084fc',
    lightSecondary: '#38bdf8',
    roughness: 0.7,
    metalness: 0.4,
  },
  emerald_crystal: {
    name: '翡翠晶岩 / Emerald Crystal',
    description: '晶莹剔透的翡翠绿晶矿与灵石光芒',
    palette: ['#064e3b', '#065f46', '#047857', '#022c22', '#0f172a'],
    emissivePalette: ['#34d399', '#10b981', '#6ee7b7', '#059669'],
    background: '#02100a',
    fogColor: '#041f14',
    lightPrimary: '#34d399',
    lightSecondary: '#10b981',
    roughness: 0.25,
    metalness: 0.6,
  },
  desert_sandstone: {
    name: '沙漠风蚀砂岩 / Desert Sandstone',
    description: '古老风蚀沉积岩与金黄夕阳风暴',
    palette: ['#78350f', '#92400e', '#b45309', '#d97706', '#451a03'],
    emissivePalette: ['#f59e0b', '#fbbf24', '#fde68a', '#d97706'],
    background: '#120a03',
    fogColor: '#1c1005',
    lightPrimary: '#fbbf24',
    lightSecondary: '#f97316',
    roughness: 0.9,
    metalness: 0.1,
  },
  touchdesigner_neon: {
    name: 'TD赛博光谱 / TouchDesigner Neon',
    description: 'TouchDesigner经典数字粒子与发光几何晶体',
    palette: ['#050505', '#111827', '#1f2937', '#030712'],
    emissivePalette: ['#00f0ff', '#ff0077', '#7000ff', '#00ff66'],
    background: '#020204',
    fogColor: '#06060c',
    lightPrimary: '#00f0ff',
    lightSecondary: '#ff0077',
    roughness: 0.2,
    metalness: 0.85,
  }
};
