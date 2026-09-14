export interface LevelInfo {
  levelId: number;
  title: string;
  description: string;
  target: string;          // 目标元素/分子名，例如 "Au" 或 "NaCl"
  targetLabel: string;     // 目标元素显示文字
  spawnPool: string[];     // 本关卡初始随机发射的元素小球列表
  ammoLimit: Record<string, number>; // 每种发射小球的限制个数
}

export const Levels: LevelInfo[] = [
  {
    levelId: 1,
    title: "初级化学任务：提纯黄金",
    description: "含金废液中富含三氯化金（AuCl₃），请通过更活泼的铁单质（Fe）将黄金置换并还原出来！",
    target: "Au",
    targetLabel: "金 (Au)",
    spawnPool: ["AuCl3", "Fe", "HCl"],
    ammoLimit: {
      "AuCl3": 4,
      "Fe": 8,
      "HCl": 6
    }
  },
  {
    levelId: 2,
    title: "中级化学任务：中和废酸",
    description: "化工厂排出了废盐酸（HCl），请用强碱氢氧化钠（NaOH）将其完美中和，生成食盐（NaCl）与水！",
    target: "NaCl",
    targetLabel: "食盐 (NaCl)",
    spawnPool: ["HCl", "NaOH", "C"],
    ammoLimit: {
      "HCl": 6,
      "NaOH": 6,
      "C": 4
    }
  },
  {
    levelId: 3,
    title: "高级化学任务：碳酸制造",
    description: "常温下碳与氧气不反应。请利用放热的酸碱中和反应（HCl + NaOH）释放的高温热浪，引燃碳（C）与氧气（O₂）合成二氧化碳（CO₂），最终与水（H₂O）化合生成碳酸（H₂CO₃）！",
    target: "H2CO3",
    targetLabel: "碳酸 (H₂CO₃)",
    spawnPool: ["C", "O2", "H2O", "HCl", "NaOH"],
    ammoLimit: {
      "C": 4,
      "O2": 4,
      "H2O": 4,
      "HCl": 4,
      "NaOH": 4
    }
  }
];
