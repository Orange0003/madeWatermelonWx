export const Height = 1408;
let width = 704;
const { innerWidth, innerHeight } = window;
if (innerHeight > innerWidth * 1.3) {
  width = Height * innerWidth / innerHeight;
  if (width < 320) width = 320;
}
export const Width = width;
export const Ratio = 35;
export const TimeStep = 1 / 120;
export const VelocityIterations = 10;
export const PositionIterations = 10;
/** 重力：移动端帧率较低，用更高重力补偿，PC 用 6 */
const isMobile = 'ontouchstart' in window || window.innerWidth < 768;
export const Gravity = isMobile ? 8.5 : 6;

export const Fruits = [
  { name: 'H', label: 'H', radius: 24, imgRadius: 24, color: 0x93c5fd, textColor: 0x1e3a8a },    // 0: 氢
  { name: 'O', label: 'O', radius: 28, imgRadius: 28, color: 0xfca5a5, textColor: 0x7f1d1d },    // 1: 氧
  { name: 'C', label: 'C', radius: 32, imgRadius: 32, color: 0x6b7280, textColor: 0xffffff },    // 2: 碳
  { name: 'Na', label: 'Na', radius: 36, imgRadius: 36, color: 0xfde047, textColor: 0x713f12 },  // 3: 钠
  { name: 'Cl', label: 'Cl', radius: 38, imgRadius: 38, color: 0x86efac, textColor: 0x14532d },  // 4: 氯
  { name: 'Zn', label: 'Zn', radius: 42, imgRadius: 42, color: 0xa5f3fc, textColor: 0x164e63 },  // 5: 锌
  { name: 'H2', label: 'H₂', radius: 46, imgRadius: 46, color: 0xbfdbfe, textColor: 0x1e40af },  // 6: 氢气
  { name: 'O2', label: 'O₂', radius: 52, imgRadius: 52, color: 0xfecaca, textColor: 0x991b1b },  // 7: 氧气
  { name: 'CO2', label: 'CO₂', radius: 58, imgRadius: 58, color: 0x4b5563, textColor: 0xf9fafb }, // 8: 二氧化碳
  { name: 'H2O', label: 'H₂O', radius: 64, imgRadius: 64, color: 0x3b82f6, textColor: 0xffffff }, // 9: 水
  { name: 'NaCl', label: 'NaCl', radius: 70, imgRadius: 70, color: 0xf3f4f6, textColor: 0x1f2937 }, // 10: 食盐
  { name: 'HCl', label: 'HCl', radius: 76, imgRadius: 76, color: 0xa7f3d0, textColor: 0x065f46 }, // 11: 盐酸
  { name: 'NaOH', label: 'NaOH', radius: 82, imgRadius: 82, color: 0xfef08a, textColor: 0x854d0e }, // 12: 氢氧化钠
  { name: 'H2CO3', label: 'H₂CO₃', radius: 90, imgRadius: 90, color: 0xe2e8f0, textColor: 0x334155, unstable: true, decompProducts: ['H2O', 'CO2'] }, // 13: 碳酸
  { name: 'ZnCl2', label: 'ZnCl₂', radius: 100, imgRadius: 100, color: 0x99f6e4, textColor: 0x115e59 }, // 14: 氯化锌
];

export interface ChemicalReaction {
  equation: string;
  products: string[];
  type: string; // 化合反应, 置换反应, 复分解反应, 氧化还原反应, 等
  heat?: number; // 放热能量级别 (0-100)
  gasCount?: number; // 产生气体泡泡的数量
  gasType?: string; // 产生的气体名称
}

// 反应数据库：定义两个反应物对应的结果
export const ChemicalReactions: Record<string, ChemicalReaction> = {
  'H+H': { equation: '2H → H₂', products: ['H2'], type: '化合反应' },
  'O+O': { equation: '2O → O₂', products: ['O2'], type: '化合反应' },
  'H2+O2': { equation: '2H₂ + O₂ → 2H₂O', products: ['H2O'], type: '化合反应 / 氧化还原反应', heat: 80 },
  'C+O2': { equation: 'C + O₂ → CO₂', products: ['CO2'], type: '化合反应 / 氧化还原反应', heat: 60 },
  'Na+Cl': { equation: '2Na + Cl₂ → 2NaCl', products: ['NaCl'], type: '化合反应 / 氧化还原反应', heat: 40 },
  'H2+Cl': { equation: 'H₂ + Cl₂ → 2HCl', products: ['HCl'], type: '化合反应 / 氧化还原反应', heat: 30 },
  'H2O+CO2': { equation: 'H₂O + CO₂ → H₂CO₃', products: ['H2CO3'], type: '化合反应' },
  'Zn+HCl': { equation: 'Zn + 2HCl → ZnCl₂ + H₂↑', products: ['ZnCl2'], type: '置换反应', gasCount: 6, gasType: 'H2' },
  'HCl+NaOH': { equation: 'HCl + NaOH → NaCl + H₂O', products: ['NaCl', 'H2O'], type: '复分解反应 / 中和反应', heat: 50 },
};

// 辅助方法，获取两个反应物对应的反应（不分顺序）
export function getReaction(nameA: string, nameB: string): ChemicalReaction | null {
  const key1 = `${nameA}+${nameB}`;
  if (ChemicalReactions[key1]) return ChemicalReactions[key1];
  const key2 = `${nameB}+${nameA}`;
  if (ChemicalReactions[key2]) return ChemicalReactions[key2];
  return null;
}

