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
const isMobile = typeof wx !== 'undefined' || 'ontouchstart' in window || window.innerWidth < 768;
export const Gravity = isMobile ? 22 : 18;

export interface ElementInfo {
  name: string;      // 唯一标识 (如 "HCl", "NaOH", "Zn")
  label: string;     // 界面显示化学式 (如 "HCl", "NaOH", "Zn")
  category: 'metal' | 'nonmetal' | 'acid' | 'base' | 'salt' | 'acid_oxide' | 'basic_oxide' | 'water' | 'gas';
  cation?: string;   // 阳离子/金属部分 (如 "Na", "Zn", "H")
  cationVal?: number;// 阳离子化合价 (如 Na: 1, Zn: 2)
  anion?: string;    // 阴离子/酸根部分 (如 "Cl", "SO4", "OH")
  anionVal?: number; // 阴离子化合价 (如 Cl: 1, SO4: 2, OH: 1)
  
  // 物理渲染配置
  radius: number;
  imgRadius: number; // 兼容老代码结构
  color: number;
  textColor: number;
  
  // 特殊性质
  unstable?: boolean; 
  decompProducts?: string[];
}

export const Fruits: ElementInfo[] = [
  { name: 'H', label: 'H', category: 'nonmetal', cation: 'H', cationVal: 1, radius: 24, imgRadius: 24, color: 0x93c5fd, textColor: 0x1e3a8a },    // 0: 氢
  { name: 'O', label: 'O', category: 'nonmetal', radius: 28, imgRadius: 28, color: 0xfca5a5, textColor: 0x7f1d1d },    // 1: 氧
  { name: 'C', label: 'C', category: 'nonmetal', radius: 32, imgRadius: 32, color: 0x6b7280, textColor: 0xffffff },    // 2: 碳
  { name: 'Na', label: 'Na', category: 'metal', cation: 'Na', cationVal: 1, radius: 36, imgRadius: 36, color: 0xfde047, textColor: 0x713f12 },  // 3: 钠
  { name: 'Cl', label: 'Cl', category: 'nonmetal', anion: 'Cl', anionVal: 1, radius: 38, imgRadius: 38, color: 0x86efac, textColor: 0x14532d },  // 4: 氯
  { name: 'Zn', label: 'Zn', category: 'metal', cation: 'Zn', cationVal: 2, radius: 42, imgRadius: 42, color: 0xa5f3fc, textColor: 0x164e63 },  // 5: 锌
  { name: 'Fe', label: 'Fe', category: 'metal', cation: 'Fe', cationVal: 2, radius: 44, imgRadius: 44, color: 0x94a3b8, textColor: 0x0f172a },  // 6: 铁
  { name: 'Cu', label: 'Cu', category: 'metal', cation: 'Cu', cationVal: 2, radius: 45, imgRadius: 45, color: 0xf97316, textColor: 0xffffff },  // 7: 铜
  { name: 'Au', label: 'Au', category: 'metal', cation: 'Au', cationVal: 3, radius: 48, imgRadius: 48, color: 0xf59e0b, textColor: 0xffffff },  // 8: 金
  { name: 'H2', label: 'H₂', category: 'gas', radius: 52, imgRadius: 52, color: 0xbfdbfe, textColor: 0x1e40af },  // 9: 氢气
  { name: 'O2', label: 'O₂', category: 'gas', radius: 56, imgRadius: 56, color: 0xfecaca, textColor: 0x991b1b },  // 10: 氧气
  { name: 'CO2', label: 'CO₂', category: 'acid_oxide', radius: 62, imgRadius: 62, color: 0x4b5563, textColor: 0xf9fafb }, // 11: 二氧化碳
  { name: 'CO', label: 'CO', category: 'gas', radius: 50, imgRadius: 50, color: 0x9ca3af, textColor: 0x1f2937 }, // 12: 一氧化碳
  { name: 'H2O', label: 'H₂O', category: 'water', radius: 68, imgRadius: 68, color: 0x3b82f6, textColor: 0xffffff }, // 13: 水
  { name: 'NaCl', label: 'NaCl', category: 'salt', cation: 'Na', cationVal: 1, anion: 'Cl', anionVal: 1, radius: 74, imgRadius: 74, color: 0xf3f4f6, textColor: 0x1f2937 }, // 14: 食盐
  { name: 'HCl', label: 'HCl', category: 'acid', cation: 'H', cationVal: 1, anion: 'Cl', anionVal: 1, radius: 80, imgRadius: 80, color: 0xa7f3d0, textColor: 0x065f46 }, // 15: 盐酸
  { name: 'NaOH', label: 'NaOH', category: 'base', cation: 'Na', cationVal: 1, anion: 'OH', anionVal: 1, radius: 86, imgRadius: 86, color: 0xfef08a, textColor: 0x854d0e }, // 16: 氢氧化钠
  { name: 'H2CO3', label: 'H₂CO₃', category: 'acid', cation: 'H', cationVal: 1, anion: 'CO3', anionVal: 2, radius: 92, imgRadius: 92, color: 0xe2e8f0, textColor: 0x334155, unstable: true, decompProducts: ['H2O', 'CO2'] }, // 17: 碳酸
  { name: 'ZnCl2', label: 'ZnCl₂', category: 'salt', cation: 'Zn', cationVal: 2, anion: 'Cl', anionVal: 1, radius: 98, imgRadius: 98, color: 0x99f6e4, textColor: 0x115e59 }, // 18: 氯化锌
  { name: 'FeCl2', label: 'FeCl₂', category: 'salt', cation: 'Fe', cationVal: 2, anion: 'Cl', anionVal: 1, radius: 96, imgRadius: 96, color: 0xdcfce7, textColor: 0x166534 }, // 19: 氯化铁 (亚铁)
  { name: 'AuCl3', label: 'AuCl₃', category: 'salt', cation: 'Au', cationVal: 3, anion: 'Cl', anionVal: 1, radius: 104, imgRadius: 104, color: 0xfef3c7, textColor: 0x92400e }, // 20: 氯化金
  { name: 'CuSO4', label: 'CuSO₄', category: 'salt', cation: 'Cu', cationVal: 2, anion: 'SO4', anionVal: 2, radius: 94, imgRadius: 94, color: 0xdbeafe, textColor: 0x1e40af }, // 21: 硫酸铜
  { name: 'FeSO4', label: 'FeSO₄', category: 'salt', cation: 'Fe', cationVal: 2, anion: 'SO4', anionVal: 2, radius: 97, imgRadius: 97, color: 0xccfbf1, textColor: 0x115e59 }, // 22: 硫酸亚铁
];

export interface ChemicalReaction {
  equation: string;
  products: string[];
  type: string; // 化合反应, 置换反应, 复分解反应, 氧化还原反应, 等
  heat?: number; // 放热能量级别 (0-100)
  gasCount?: number; // 产生气体泡泡的数量
  gasType?: string; // 产生的气体名称
  requireHeat?: boolean; // 是否需要外部加热/点燃条件才能反应
}

// 辅助方法，将阿拉伯数字转化为化学下标符号
export function formatSubscripts(formula: string): string {
  const subs: Record<string, string> = {
    '0': '₀', '1': '₁', '2': '₂', '3': '₃', '4': '₄',
    '5': '₅', '6': '₆', '7': '₇', '8': '₈', '9': '₉'
  };
  return formula.split('').map(char => subs[char] || char).join('');
}

// 核心配平方法：根据正负化合价，拼出分子式 (如 Zn: 2 与 Cl: 1 结合为 ZnCl2)
export function balanceFormula(cation: string, cationVal: number, anion: string, anionVal: number): string {
  const gcd = (a: number, b: number): number => b ? gcd(b, a % b) : a;
  const commonFactor = gcd(cationVal, anionVal);
  const cationCount = anionVal / commonFactor;
  const anionCount = cationVal / commonFactor;
  
  let catPart = cation;
  if (cationCount > 1) {
    catPart += cationCount;
  }
  
  let anPart = anion;
  const isPolyatomic = ['SO4', 'CO3', 'OH', 'NO3'].includes(anion);
  if (anionCount > 1) {
    anPart = isPolyatomic ? `(${anion})${anionCount}` : `${anion}${anionCount}`;
  }
  
  return catPart + anPart;
}

// 动态规则推导器：碰撞时分析反应物属性并计算反应结果
export function getReaction(nameA: string, nameB: string): ChemicalReaction | null {
  const isMatch = (x: string, y: string) => (nameA === x && nameB === y) || (nameA === y && nameB === x);

  // 1. 单质化合反应 (H + H -> H2, O + O -> O2)
  if (isMatch('H', 'H')) {
    return { equation: '2H → H₂', products: ['H2'], type: '化合反应' };
  }
  if (isMatch('O', 'O')) {
    return { equation: '2O → O₂', products: ['O2'], type: '化合反应' };
  }
  
  // 2. 双原子/多分子化合与燃烧 (需要点燃/高温条件)
  if (isMatch('H2', 'O2')) {
    return { equation: '2H₂ + O₂ → 2H₂O', products: ['H2O'], type: '化合反应 / 氧化还原反应', heat: 80, requireHeat: true };
  }
  if (isMatch('C', 'O2')) {
    // 默认是充分燃烧的方程，游戏逻辑层会根据浓度判定是否修改产物为 CO
    return { equation: 'C + O₂ → CO₂', products: ['CO2'], type: '化合反应 / 氧化还原反应', heat: 60, requireHeat: true };
  }
  if (isMatch('Na', 'Cl')) {
    return { equation: '2Na + Cl₂ → 2NaCl', products: ['NaCl'], type: '化合反应 / 氧化还原反应', heat: 40 };
  }
  if (isMatch('H2', 'Cl')) {
    return { equation: 'H₂ + Cl₂ → 2HCl', products: ['HCl'], type: '化合反应', heat: 30 };
  }
  if (isMatch('H2O', 'CO2')) {
    return { equation: 'H₂O + CO₂ → H₂CO₃', products: ['H2CO3'], type: '化合反应' };
  }

  // 3. 复分解反应（酸碱中和）: Acid + Base -> Salt + Water
  const elA = Fruits.find(f => f.name === nameA);
  const elB = Fruits.find(f => f.name === nameB);
  if (!elA || !elB) return null;

  const [first, second] = elA.category < elB.category ? [elA, elB] : [elB, elA];

  if (first.category === 'acid' && second.category === 'base') {
    if (first.anion && second.cation) {
      const saltName = balanceFormula(second.cation, second.cationVal || 1, first.anion, first.anionVal || 1);
      const eq = `${first.label} + ${second.label} → ${formatSubscripts(saltName)} + H₂O`;
      return {
        equation: eq,
        products: [saltName, 'H2O'],
        type: '复分解反应 / 中和反应',
        heat: 50
      };
    }
  }

  // 4. 置换反应 A：活性金属 + 酸 -> 盐 + H2
  if (first.category === 'acid' && second.category === 'metal') {
    const activitySeries = ["K", "Ca", "Na", "Mg", "Al", "Zn", "Fe", "Sn", "Pb", "H", "Cu", "Hg", "Ag", "Pt", "Au"];
    const metalIdx = activitySeries.indexOf(second.name);
    const hydrogenIdx = activitySeries.indexOf('H');
    
    if (metalIdx !== -1 && metalIdx < hydrogenIdx && first.anion) {
      const valency = second.cationVal || 2;
      const saltName = balanceFormula(second.name, valency, first.anion, first.anionVal || 1);
      const eq = `${second.label} + ${first.label} → ${formatSubscripts(saltName)} + H₂↑`;
      return {
        equation: eq,
        products: [saltName],
        type: '置换反应',
        gasCount: 5,
        gasType: 'H2'
      };
    }
  }

  // 5. 置换反应 B：活泼金属 + 金属盐溶液 -> 新盐 + 被置换金属
  if (first.category === 'metal' && second.category === 'salt') {
    const activitySeries = ["K", "Ca", "Na", "Mg", "Al", "Zn", "Fe", "Sn", "Pb", "H", "Cu", "Hg", "Ag", "Pt", "Au"];
    const metalAIdx = activitySeries.indexOf(first.name);
    const metalBIdx = activitySeries.indexOf(second.cation || '');
    
    if (metalAIdx !== -1 && metalBIdx !== -1 && metalAIdx < metalBIdx && second.anion && second.cation) {
      const valencyA = first.cationVal || 2;
      const newSaltName = balanceFormula(first.name, valencyA, second.anion, second.anionVal || 1);
      const metalBEl = Fruits.find(f => f.name === second.cation);
      const eq = `${first.label} + ${second.label} → ${formatSubscripts(newSaltName)} + ${metalBEl?.label || second.cation}`;
      return {
        equation: eq,
        products: [newSaltName, second.cation],
        type: '置换反应'
      };
    }
  }

  return null;
}
