import React, { useMemo } from 'react';
import katex from 'katex';

interface MathFormulaProps {
  formula: string;
  displayMode?: boolean;
  className?: string;
}

/**
 * Translates common scientific Unicode and ASCII symbols into valid KaTeX syntax.
 */
function toKatexSyntax(raw: string): string {
  let s = raw.trim();
  // Strip outer quotes if any
  if ((s.startsWith('"') && s.endsWith('"')) || (s.startsWith("'") && s.endsWith("'"))) {
    s = s.slice(1, -1);
  }
  // Common replacements for Unicode characters
  return s
    .replace(/Δ/g, '\\Delta ')
    .replace(/λ/g, '\\lambda ')
    .replace(/ε/g, '\\varepsilon ')
    .replace(/μ/g, '\\mu ')
    .replace(/σ/g, '\\sigma ')
    .replace(/ρ/g, '\\rho ')
    .replace(/θ/g, '\\theta ')
    .replace(/η/g, '\\eta ')
    .replace(/ω/g, '\\omega ')
    .replace(/ν/g, '\\nu ')
    .replace(/π/g, '\\pi ')
    .replace(/√\(([^)]+)\)/g, '\\sqrt{$1}')
    .replace(/√/g, '\\sqrt{}')
    .replace(/²/g, '^2')
    .replace(/³/g, '^3')
    .replace(/·/g, ' \\cdot ')
    .replace(/×/g, ' \\times ')
    .replace(/±/g, ' \\pm ')
    .replace(/≤/g, ' \\le ')
    .replace(/≥/g, ' \\ge ')
    .replace(/≠/g, ' \\ne ')
    .replace(/−/g, '-');
}

export const MathFormula: React.FC<MathFormulaProps> = ({
  formula,
  displayMode = false,
  className = '',
}) => {
  const rendered = useMemo(() => {
    if (!formula) return null;
    try {
      const tex = toKatexSyntax(formula);
      const html = katex.renderToString(tex, {
        displayMode,
        throwOnError: false,
        strict: false,
      });
      return { html, isKatex: true };
    } catch {
      return { html: formula, isKatex: false };
    }
  }, [formula, displayMode]);

  if (!rendered) return null;

  if (rendered.isKatex) {
    return (
      <span
        className={`math-formula ${displayMode ? 'math-display' : 'math-inline'} ${className}`}
        dangerouslySetInnerHTML={{ __html: rendered.html }}
      />
    );
  }

  return (
    <span className={`math-formula math-plain ${displayMode ? 'math-display' : 'math-inline'} ${className}`}>
      {formula}
    </span>
  );
};
