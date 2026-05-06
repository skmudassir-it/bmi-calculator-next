"use client";

import { useState, useEffect, useCallback } from "react";
import { motion, AnimatePresence } from "framer-motion";
import { Calculator, Ruler, Weight, History, Trash2, Heart } from "lucide-react";

// ─── BMI LOGIC ────────────────────────────────────────────────────────────────

type BMICategory = {
  label: string;
  range: [number, number];
  color: string;
  bgColor: string;
  textColor: string;
  emoji: string;
};

const categories: BMICategory[] = [
  {
    label: "Underweight",
    range: [0, 18.5],
    color: "#3b82f6",
    bgColor: "bg-blue-500",
    textColor: "text-blue-400",
    emoji: "🟦",
  },
  {
    label: "Normal",
    range: [18.5, 25],
    color: "#22c55e",
    bgColor: "bg-green-500",
    textColor: "text-green-400",
    emoji: "🟩",
  },
  {
    label: "Overweight",
    range: [25, 30],
    color: "#f59e0b",
    bgColor: "bg-amber-500",
    textColor: "text-amber-400",
    emoji: "🟨",
  },
  {
    label: "Obese",
    range: [30, 60],
    color: "#ef4444",
    bgColor: "bg-red-500",
    textColor: "text-red-400",
    emoji: "🟥",
  },
];

function getBMICategory(bmi: number): BMICategory {
  return (
    categories.find((c) => bmi >= c.range[0] && bmi < c.range[1]) ??
    categories[categories.length - 1]
  );
}

function calculateBMI(weight: number, heightCm: number): number {
  return Math.round((weight / Math.pow(heightCm / 100, 2)) * 100) / 100;
}

// ─── GAUGE COMPONENT ──────────────────────────────────────────────────────────

function BMIGauge({ bmi }: { bmi: number }) {
  const category = getBMICategory(bmi);
  // Map BMI 0-40 to angle -90 to +90 (180 degrees total)
  const clampedBmi = Math.max(5, Math.min(40, bmi));
  const angle = (clampedBmi / 40) * 180 - 90;

  return (
    <div className="relative w-64 h-36 mx-auto mb-4 overflow-hidden">
      {/* Arc background */}
      <svg viewBox="0 0 200 120" className="w-full">
        {/* Background arc */}
        <path
          d="M 10 110 A 90 90 0 0 1 190 110"
          fill="none"
          stroke="#1f2937"
          strokeWidth="16"
          strokeLinecap="round"
        />
        {/* Category segments */}
        {categories.map((cat, i) => {
          const startAngle = (cat.range[0] / 40) * 180;
          const endAngle = (cat.range[1] / 40) * 180;
          const largeArc = endAngle - startAngle > 90 ? 1 : 0;
          const startRad = ((startAngle - 90) * Math.PI) / 180;
          const endRad = ((endAngle - 90) * Math.PI) / 180;
          const r = 90;
          const cx = 100,
            cy = 110;
          const x1 = cx + r * Math.cos(startRad);
          const y1 = cy + r * Math.sin(startRad);
          const x2 = cx + r * Math.cos(endRad);
          const y2 = cy + r * Math.sin(endRad);

          return (
            <path
              key={cat.label}
              d={`M ${x1} ${y1} A ${r} ${r} 0 ${largeArc} 1 ${x2} ${y2}`}
              fill="none"
              stroke={cat.color}
              strokeWidth="16"
              strokeLinecap="butt"
              opacity={0.3}
            />
          );
        })}
        {/* Needle */}
        <motion.line
          x1="100"
          y1="110"
          x2={100 + 75 * Math.cos(((angle - 90) * Math.PI) / 180)}
          y2={110 + 75 * Math.sin(((angle - 90) * Math.PI) / 180)}
          stroke="white"
          strokeWidth="2.5"
          strokeLinecap="round"
          initial={{ opacity: 0 }}
          animate={{ opacity: 1 }}
          transition={{ delay: 0.3 }}
        />
        {/* Needle center dot */}
        <circle cx="100" cy="110" r="6" fill="white" />
        <circle cx="100" cy="110" r="3" fill="#111827" />
      </svg>

      {/* BMI value */}
      <motion.div
        className="absolute bottom-3 left-1/2 -translate-x-1/2 text-center"
        initial={{ opacity: 0, y: 10 }}
        animate={{ opacity: 1, y: 0 }}
        transition={{ delay: 0.2 }}
      >
        <span className="text-3xl font-bold text-white tabular-nums">
          {bmi.toFixed(1)}
        </span>
      </motion.div>
    </div>
  );
}

// ─── HISTORY ITEM ─────────────────────────────────────────────────────────────

type Calculation = {
  weight: number;
  height: number;
  bmi: number;
  category: string;
  color: string;
  date: string;
};

// ─── MAIN PAGE ────────────────────────────────────────────────────────────────

export default function Home() {
  const [weight, setWeight] = useState("");
  const [height, setHeight] = useState("");
  const [unit, setUnit] = useState<"metric" | "imperial">("metric");
  const [bmi, setBmi] = useState<number | null>(null);
  const [history, setHistory] = useState<Calculation[]>([]);
  const [showHistory, setShowHistory] = useState(false);

  // Load history from localStorage
  useEffect(() => {
    try {
      const saved = localStorage.getItem("bmi-history");
      if (saved) setHistory(JSON.parse(saved));
    } catch {}
  }, []);

  const saveToHistory = useCallback((calc: Calculation) => {
    setHistory((prev) => {
      const updated = [calc, ...prev].slice(0, 20);
      localStorage.setItem("bmi-history", JSON.stringify(updated));
      return updated;
    });
  }, []);

  const clearHistory = () => {
    setHistory([]);
    localStorage.removeItem("bmi-history");
  };

  const handleCalculate = () => {
    let w = parseFloat(weight);
    let h = parseFloat(height);

    if (!w || !h || w <= 0 || h <= 0) return;

    // Convert imperial to metric if needed
    if (unit === "imperial") {
      // weight in lbs -> kg, height in inches -> cm
      w = w * 0.453592;
      h = h * 2.54;
    }

    const result = calculateBMI(w, h);
    setBmi(result);

    const cat = getBMICategory(result);
    saveToHistory({
      weight: parseFloat(weight),
      height: parseFloat(height),
      bmi: result,
      category: cat.label,
      color: cat.color,
      date: new Date().toLocaleString(),
    });
  };

  const category = bmi !== null ? getBMICategory(bmi) : null;

  return (
    <div className="min-h-screen bg-[#0a0a0f] font-sans overflow-hidden relative">
      {/* Background gradients */}
      <div className="absolute inset-0 pointer-events-none">
        <div className="absolute -top-20 -left-20 w-96 h-96 rounded-full bg-blue-900/10 blur-[100px]" />
        <div className="absolute -bottom-20 -right-20 w-96 h-96 rounded-full bg-emerald-900/10 blur-[100px]" />
        <div className="absolute top-1/2 left-1/2 -translate-x-1/2 -translate-y-1/2 w-[500px] h-[500px] rounded-full bg-violet-900/5 blur-[80px]" />
      </div>

      <div className="relative z-10 max-w-lg mx-auto px-4 py-8 sm:py-16">
        {/* ── Header ── */}
        <motion.div
          className="text-center mb-10"
          initial={{ opacity: 0, y: -20 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ duration: 0.6 }}
        >
          <motion.div
            className="inline-flex items-center justify-center w-16 h-16 rounded-2xl bg-gradient-to-br from-blue-500 to-emerald-500 mb-5 shadow-lg shadow-blue-500/20"
            whileHover={{ scale: 1.05, rotate: 5 }}
          >
            <Calculator className="w-8 h-8 text-white" />
          </motion.div>
          <h1 className="text-3xl sm:text-4xl font-bold">
            <span className="bg-gradient-to-r from-blue-400 via-emerald-400 to-teal-400 bg-clip-text text-transparent">
              BMI Calculator
            </span>
          </h1>
          <p className="mt-2 text-zinc-500 text-sm">
            Body Mass Index — know your health numbers
          </p>
        </motion.div>

        {/* ── Unit Toggle ── */}
        <motion.div
          className="flex justify-center mb-6"
          initial={{ opacity: 0 }}
          animate={{ opacity: 1 }}
          transition={{ delay: 0.2 }}
        >
          <div className="flex p-1 rounded-xl bg-white/[0.04] border border-white/[0.06]">
            {(["metric", "imperial"] as const).map((u) => (
              <button
                key={u}
                onClick={() => {
                  setUnit(u);
                  setWeight("");
                  setHeight("");
                  setBmi(null);
                }}
                className={`relative px-5 py-2 rounded-lg text-sm font-medium transition-colors ${
                  unit === u ? "text-white" : "text-zinc-500 hover:text-zinc-300"
                }`}
              >
                {unit === u && (
                  <motion.div
                    layoutId="unitToggle"
                    className="absolute inset-0 rounded-lg bg-white/10"
                    transition={{ type: "spring", stiffness: 400, damping: 30 }}
                  />
                )}
                <span className="relative z-10">
                  {u === "metric" ? "Metric (kg/cm)" : "Imperial (lbs/in)"}
                </span>
              </button>
            ))}
          </div>
        </motion.div>

        {/* ── Input Form ── */}
        <motion.div
          className="space-y-4 mb-8"
          initial={{ opacity: 0, y: 20 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ delay: 0.3 }}
        >
          {/* Weight */}
          <div className="relative">
            <label className="block text-sm text-zinc-400 mb-2 font-medium">
              {unit === "metric" ? "Weight (kg)" : "Weight (lbs)"}
            </label>
            <div className="relative">
              <input
                type="number"
                value={weight}
                onChange={(e) => setWeight(e.target.value)}
                placeholder={unit === "metric" ? "e.g. 70" : "e.g. 154"}
                className="w-full h-14 pl-12 pr-4 rounded-xl bg-white/[0.04] border border-white/[0.08] text-white placeholder:text-zinc-600 focus:outline-none focus:border-blue-500/50 focus:ring-2 focus:ring-blue-500/20 transition-all text-lg"
                onKeyDown={(e) => e.key === "Enter" && handleCalculate()}
              />
              <Weight className="absolute left-4 top-1/2 -translate-y-1/2 w-5 h-5 text-zinc-500" />
            </div>
          </div>

          {/* Height */}
          <div className="relative">
            <label className="block text-sm text-zinc-400 mb-2 font-medium">
              {unit === "metric" ? "Height (cm)" : "Height (inches)"}
            </label>
            <div className="relative">
              <input
                type="number"
                value={height}
                onChange={(e) => setHeight(e.target.value)}
                placeholder={unit === "metric" ? "e.g. 175" : "e.g. 70"}
                className="w-full h-14 pl-12 pr-4 rounded-xl bg-white/[0.04] border border-white/[0.08] text-white placeholder:text-zinc-600 focus:outline-none focus:border-emerald-500/50 focus:ring-2 focus:ring-emerald-500/20 transition-all text-lg"
                onKeyDown={(e) => e.key === "Enter" && handleCalculate()}
              />
              <Ruler className="absolute left-4 top-1/2 -translate-y-1/2 w-5 h-5 text-zinc-500" />
            </div>
          </div>

          {/* Calculate Button */}
          <motion.button
            onClick={handleCalculate}
            className="w-full h-14 rounded-xl bg-gradient-to-r from-blue-500 to-emerald-500 text-white font-semibold text-lg shadow-lg shadow-blue-500/25 hover:shadow-blue-500/40 transition-shadow"
            whileHover={{ scale: 1.02 }}
            whileTap={{ scale: 0.98 }}
            disabled={!weight || !height}
          >
            Calculate BMI
          </motion.button>
        </motion.div>

        {/* ── Result ── */}
        <AnimatePresence mode="wait">
          {bmi !== null && category && (
            <motion.div
              key="result"
              initial={{ opacity: 0, scale: 0.9, y: 20 }}
              animate={{ opacity: 1, scale: 1, y: 0 }}
              exit={{ opacity: 0, scale: 0.9, y: -20 }}
              transition={{ type: "spring", stiffness: 200, damping: 20 }}
              className="rounded-2xl bg-white/[0.03] border border-white/[0.06] p-6 mb-8 backdrop-blur-sm"
            >
              {/* Gauge */}
              <BMIGauge bmi={bmi} />

              {/* Category */}
              <motion.div
                className="text-center"
                initial={{ opacity: 0 }}
                animate={{ opacity: 1 }}
                transition={{ delay: 0.4 }}
              >
                <span
                  className="inline-block px-4 py-1.5 rounded-full text-sm font-semibold"
                  style={{
                    backgroundColor: category.color + "20",
                    color: category.color,
                    border: `1px solid ${category.color}40`,
                  }}
                >
                  {category.emoji} {category.label}
                </span>
              </motion.div>

              {/* Info */}
              <motion.p
                className="text-center text-zinc-500 text-xs mt-3"
                initial={{ opacity: 0 }}
                animate={{ opacity: 1 }}
                transition={{ delay: 0.5 }}
              >
                BMI = weight (kg) / height² (m)
              </motion.p>
            </motion.div>
          )}
        </AnimatePresence>

        {/* ── History Toggle ── */}
        <motion.div
          className="flex items-center justify-between mb-4"
          initial={{ opacity: 0 }}
          animate={{ opacity: 1 }}
          transition={{ delay: 0.5 }}
        >
          <button
            onClick={() => setShowHistory(!showHistory)}
            className="flex items-center gap-2 text-sm text-zinc-500 hover:text-zinc-300 transition-colors"
          >
            <History className="w-4 h-4" />
            History ({history.length})
          </button>
          {history.length > 0 && (
            <button
              onClick={clearHistory}
              className="flex items-center gap-1 text-xs text-zinc-600 hover:text-red-400 transition-colors"
            >
              <Trash2 className="w-3 h-3" />
              Clear
            </button>
          )}
        </motion.div>

        {/* ── History List ── */}
        <AnimatePresence>
          {showHistory && (
            <motion.div
              initial={{ opacity: 0, height: 0 }}
              animate={{ opacity: 1, height: "auto" }}
              exit={{ opacity: 0, height: 0 }}
              className="overflow-hidden"
            >
              {history.length === 0 ? (
                <p className="text-center text-zinc-600 text-sm py-6">
                  No calculations yet
                </p>
              ) : (
                <div className="space-y-2 mb-8">
                  {history.map((item, i) => (
                    <motion.div
                      key={item.date + i}
                      initial={{ opacity: 0, x: -10 }}
                      animate={{ opacity: 1, x: 0 }}
                      transition={{ delay: i * 0.03 }}
                      className="flex items-center justify-between p-3 rounded-xl bg-white/[0.02] border border-white/[0.04]"
                    >
                      <div className="flex items-center gap-3">
                        <div
                          className="w-2.5 h-2.5 rounded-full"
                          style={{ backgroundColor: item.color }}
                        />
                        <div>
                          <p className="text-white text-sm font-medium">
                            BMI: {item.bmi.toFixed(1)}
                          </p>
                          <p className="text-zinc-500 text-xs">
                            {item.weight}{unit === "metric" ? "kg" : "lbs"} ·{" "}
                            {item.height}{unit === "metric" ? "cm" : "in"}
                          </p>
                        </div>
                      </div>
                      <span
                        className="text-xs font-medium px-2 py-1 rounded-full"
                        style={{
                          backgroundColor: item.color + "15",
                          color: item.color,
                        }}
                      >
                        {item.category}
                      </span>
                    </motion.div>
                  ))}
                </div>
              )}
            </motion.div>
          )}
        </AnimatePresence>

        {/* ── Footer ── */}
        <motion.footer
          className="text-center pt-8 border-t border-white/[0.05]"
          initial={{ opacity: 0 }}
          animate={{ opacity: 1 }}
          transition={{ delay: 0.8 }}
        >
          <p className="text-zinc-600 text-xs flex items-center justify-center gap-1.5">
            Made with <Heart className="w-3 h-3 text-red-500" /> by Mudassir Shaik
          </p>
        </motion.footer>
      </div>
    </div>
  );
}
