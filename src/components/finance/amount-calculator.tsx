import { useId, useState } from "react";
import { Delete } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { calculateAmount } from "@/lib/finance/amount-calculator";
import { formatPeso } from "@/lib/money";

const keys = ["7", "8", "9", "÷", "4", "5", "6", "×", "1", "2", "3", "−", "0", ".", "⌫", "+"];

export function AmountCalculator({
  id,
  initialExpression,
  onApply,
}: {
  id: string;
  initialExpression: string;
  onApply: (amount: number) => void;
}) {
  const [expression, setExpression] = useState(initialExpression);
  const [showError, setShowError] = useState(false);
  const inputId = useId();
  const resultId = useId();
  const amount = calculateAmount(expression);

  function apply() {
    if (amount === null) setShowError(true);
    else onApply(amount);
  }

  function update(value: string) {
    setExpression(value.slice(0, 100));
    setShowError(false);
  }

  return (
    <section id={id} aria-label="Calculator" className="mx-auto flex w-full max-w-xs flex-col gap-2 rounded-xl border bg-muted/40 p-3">
      <label htmlFor={inputId} className="sr-only">Calculation</label>
      <Input
        id={inputId}
        value={expression}
        onChange={(event) => update(event.target.value)}
        onKeyDown={(event) => {
          if (event.key === "Enter") {
            event.preventDefault();
            apply();
          }
        }}
        aria-describedby={resultId}
        aria-invalid={showError}
        autoComplete="off"
        spellCheck={false}
        placeholder="0"
        className="h-11 bg-background text-right text-base tabular-nums"
      />
      <div id={resultId} className="min-h-5 text-right text-sm tabular-nums">
        {showError ? (
          <span role="alert" className="text-destructive">Enter a calculation with a valid positive amount.</span>
        ) : amount !== null ? (
          <span className="text-muted-foreground">{formatPeso(amount)}</span>
        ) : null}
      </div>
      <div className="grid grid-cols-4 gap-2">
        {keys.map((key) => (
          <Button
            key={key}
            type="button"
            variant="outline"
            aria-label={key === "⌫" ? "Backspace" : undefined}
            onClick={() => update(key === "⌫" ? expression.slice(0, -1) : expression + key)}
            className="h-11 text-base tabular-nums"
          >
            {key === "⌫" ? <Delete aria-hidden="true" /> : key}
          </Button>
        ))}
      </div>
      <div className="grid grid-cols-4 gap-2">
        <Button type="button" variant="ghost" onClick={() => update("")} className="h-11">Clear</Button>
        <Button type="button" onClick={apply} className="col-span-3 h-11">Use amount</Button>
      </div>
    </section>
  );
}
