import { useState } from "react";

type Op = "+" | "-" | "×" | "÷" | "^" | null;

export function CalculatorApp() {
  const [display, setDisplay] = useState("0");
  const [prev, setPrev] = useState<number | null>(null);
  const [op, setOp] = useState<Op>(null);
  const [fresh, setFresh] = useState(true);
  const [scientific, setScientific] = useState(false);
  const [history, setHistory] = useState<string[]>([]);

  const compute = (a: number, b: number, operator: Op): number => {
    switch (operator) {
      case "+": return a + b;
      case "-": return a - b;
      case "×": return a * b;
      case "÷": return b === 0 ? NaN : a / b;
      case "^": return Math.pow(a, b);
      default: return b;
    }
  };

  const format = (value: number) =>
    Number.isFinite(value) ? String(Math.round(value * 1e10) / 1e10) : "Erro";

  const pushHistory = (expr: string, value: string) =>
    setHistory((h) => [`${expr} = ${value}`, ...h].slice(0, 5));

  const unary = (fn: (n: number) => number, label: string) => {
    const n = Number(display);
    const v = format(fn(n));
    pushHistory(`${label}(${display})`, v);
    setDisplay(v);
    setFresh(true);
  };

  const press = (key: string) => {
    if (/^[0-9]$/.test(key)) {
      setDisplay((d) => (fresh || d === "0" ? key : d + key));
      setFresh(false);
      return;
    }
    if (key === ".") {
      if (fresh) { setDisplay("0."); setFresh(false); }
      else if (!display.includes(".")) setDisplay(display + ".");
      return;
    }
    if (key === "C") {
      setDisplay("0"); setPrev(null); setOp(null); setFresh(true); return;
    }
    if (key === "⌫") {
      setDisplay((d) => (d.length <= 1 ? "0" : d.slice(0, -1))); return;
    }
    if (key === "±") {
      setDisplay((d) => (d.startsWith("-") ? d.slice(1) : `-${d}`)); return;
    }
    if (key === "%") { setDisplay((d) => format(Number(d) / 100)); return; }
    if (key === "π") { setDisplay(format(Math.PI)); setFresh(true); return; }
    if (key === "sin") { unary((n) => Math.sin((n * Math.PI) / 180), "sin"); return; }
    if (key === "cos") { unary((n) => Math.cos((n * Math.PI) / 180), "cos"); return; }
    if (key === "tan") { unary((n) => Math.tan((n * Math.PI) / 180), "tan"); return; }
    if (key === "√") { unary(Math.sqrt, "√"); return; }
    if (key === "x²") { unary((n) => n * n, "x²"); return; }
    if (key === "ln") { unary(Math.log, "ln"); return; }
    if (key === "1/x") { unary((n) => 1 / n, "1/x"); return; }

    if (["+", "-", "×", "÷", "^"].includes(key)) {
      const current = Number(display);
      if (prev !== null && op && !fresh) {
        const result = compute(prev, current, op);
        pushHistory(`${format(prev)} ${op} ${display}`, format(result));
        setDisplay(format(result));
        setPrev(result);
      } else {
        setPrev(current);
      }
      setOp(key as Op);
      setFresh(true);
      return;
    }
    if (key === "=") {
      if (prev !== null && op) {
        const result = compute(prev, Number(display), op);
        const out = format(result);
        pushHistory(`${format(prev)} ${op} ${display}`, out);
        setDisplay(out);
        setPrev(null);
        setOp(null);
        setFresh(true);
      }
    }
  };

  const keys = [
    ["%", "C", "⌫", "÷"],
    ["7", "8", "9", "×"],
    ["4", "5", "6", "-"],
    ["1", "2", "3", "+"],
    ["±", "0", ".", "="]
  ];

  const sciKeys = [
    ["sin", "cos", "tan", "π"],
    ["√", "x²", "xʸ", "ln"],
    ["1/x", "(", ")", "^"]
  ];

  const opClass = (key: string) => ["÷", "×", "-", "+", "^", "="].includes(key) ? "op" : "";

  return (
    <div className="calc-root">
      <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", padding: "6px 10px 0" }}>
        <span style={{ fontSize: 11, opacity: 0.7 }}>Calculadora</span>
        <button className={`win-btn ${scientific ? "accent" : ""}`} style={{ fontSize: 10, padding: "3px 8px" }} onClick={() => setScientific((v) => !v)}>
          {scientific ? "Científica" : "Padrão"}
        </button>
      </div>
      <div className="calc-display">{prev !== null && op ? `${format(prev)} ${op}` : ""}</div>
      <div className="calc-value">{display}</div>
      {history.length > 0 && (
        <div style={{ fontSize: 10, opacity: 0.6, textAlign: "right", padding: "0 12px 4px", overflow: "hidden", whiteSpace: "nowrap" }}>
          {history[0]}
        </div>
      )}
      {scientific && (
        <div className="calc-keys" style={{ gridTemplateColumns: "repeat(4, 1fr)", flex: "0 0 auto" }}>
          {sciKeys.flat().map((key) => (
            <button key={key} className={`calc-key ${opClass(key)}`} style={{ fontSize: 12 }} onClick={() => press(key)}>
              {key}
            </button>
          ))}
        </div>
      )}
      <div className="calc-keys">
        {keys.flat().map((key) => (
          <button key={key} className={`calc-key ${opClass(key)} ${key === "=" ? "eq" : ""}`} onClick={() => press(key)}>
            {key}
          </button>
        ))}
      </div>
    </div>
  );
}
