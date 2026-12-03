import { parsePeso } from "@/lib/money";

export function calculateAmount(expression: string): number | null {
  const input = expression.trim().replaceAll("×", "*").replaceAll("÷", "/").replaceAll("−", "-");
  if (input.length > 100 || !/^(?:\d+\.?\d*|\.\d+)(?:\s*[+*/-]\s*(?:\d+\.?\d*|\.\d+))*$/.test(input)) {
    return null;
  }

  const [first, ...operations] = input.split(/\s*([+*/-])\s*/);
  let total = 0;
  let term = Number(first);
  for (let index = 0; index < operations.length; index += 2) {
    const operator = operations[index];
    const value = Number(operations[index + 1]);
    if (operator === "*") {
      term *= value;
    } else if (operator === "/") {
      if (value === 0) return null;
      term /= value;
    } else {
      total += term;
      term = operator === "-" ? -value : value;
    }
  }

  const result = total + term;
  if (!Number.isFinite(result) || result <= 0) return null;
  const scaled = result * 100;
  const centavos = Math.round(scaled + Number.EPSILON * scaled);
  return parsePeso((centavos / 100).toFixed(2));
}
