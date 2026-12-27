import { useState } from "react";

type Op = "+" | "-" | "×" | "÷" | null;

export function CalculatorApp() {
  const [display, setDisplay] = useState("0");
  const [prev, setPrev] = useState<number | null>(null);
  const [op, setOp] = useState<Op>(null);
  const [fresh, setFresh] = useState(true);

  const compute = (a: number, b: number, operator: Op): number => {
    switch (operator) {
      case "+": return a + b;
      case "-": return a - b;
      case "×": return a * b;
      case "÷": return b === 0 ? NaN : a / b;
      default: return b;
    }
  };

  const format = (value: number) =>
    Number.isFinite(value) ? String(Math.round(value * 1e10) / 1e10) : "Erro";

  const press = (key: string) => {
    if (/^[0-9]$/.test(key)) {
      setDisplay((d) => (fresh || d === "0" ? key : d + key));
      setFresh(false);
      return;
    }
    if (key === ".") {
      if (fresh) {
        setDisplay("0.");
        setFresh(false);
      } else if (!display.includes(".")) {
        setDisplay(display + ".");
      }
      return;
    }
    if (key === "C") {
      setDisplay("0");
      setPrev(null);
      setOp(null);
      setFresh(true);
      return;
    }
    if (key === "⌫") {
      setDisplay((d) => (d.length <= 1 ? "0" : d.slice(0, -1)));
      return;
    }
    if (key === "±") {
      setDisplay((d) => (d.startsWith("-") ? d.slice(1) : `-${d}`));
      return;
    }
    if (key === "%") {
      setDisplay((d) => format(Number(d) / 100));
      return;
    }
    if (["+", "-", "×", "÷"].includes(key)) {
      const current = Number(display);
      if (prev !== null && op && !fresh) {
        const result = compute(prev, current, op);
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
        setDisplay(format(result));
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

  const opClass = (key: string) =>
    ["÷", "×", "-", "+", "="].includes(key) ? "op" : "";

  return (
    <div className="calc-root">
      <div className="calc-display">
        {prev !== null && op ? `${format(prev)} ${op}` : ""}
      </div>
      <div className="calc-value">{display}</div>
      <div className="calc-keys">
        {keys.flat().map((key) => (
          <button
            key={key}
            className={`calc-key ${opClass(key)} ${key === "=" ? "eq" : ""}`}
            onClick={() => press(key)}
          >
            {key}
          </button>
        ))}
      </div>
    </div>
  );
}
