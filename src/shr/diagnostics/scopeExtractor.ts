import fs from 'node:fs';
import path from 'node:path';

export const SCOPE_DIMENSIONS = [
  '01_files_and_structure',
  '02_dependencies_and_boundaries',
  '03_contracts_types_and_schemas',
  '04_business_logic_and_math',
  '05_state_and_lifecycle',
  '06_persistence_and_storage',
  '07_configuration_and_env',
  '08_selectors_and_inputs',
  '09_events_and_actions',
  '10_read_and_render',
  '11_styles_layout_and_theme',
  '12_fonts_and_typography',
  '13_icons_labels_and_dictionary',
  '14_errors_empty_and_edge_cases',
  '15_security_and_sanitization',
  '16_performance_and_side_effects',
  '17_tests_and_guards',
  '18_docs_logs_and_observability',
] as const;

export type ScopeDimension = (typeof SCOPE_DIMENSIONS)[number];

export interface DimensionHit {
  file: string;
  line: number;
  code: string;
}

export interface ScopeReport {
  scope: string;
  files: Array<{ path: string; lines: number }>;
  dimensions: Record<ScopeDimension, DimensionHit[]>;
}

const PATTERNS: Record<ScopeDimension, RegExp> = {
  '01_files_and_structure': /^\s*export\s+(?:default\s+)?(?:function|const|class|interface|type|enum)\b/,
  '02_dependencies_and_boundaries': /^\s*(?:import|export)\b.*from\s+['"]/,
  '03_contracts_types_and_schemas':
    /\b(?:interface|type|enum|schema|z\.|Zod|satisfies|implements|extends)\b|\b[A-Za-z0-9_]+(?:Props|State|Payload|Result|Config|Options)\b/,
  '04_business_logic_and_math':
    /\b(?:calc|compute|resolve|normalize|validate|parse|safeParse|filter|reduce|map|sort|Math\.)\b/,
  '05_state_and_lifecycle':
    /\b(?:useState|useEffect|useLayoutEffect|useMemo|useCallback|useRef|setState|getState|create\()\b/,
  '06_persistence_and_storage':
    /\b(?:localStorage|sessionStorage|indexedDB|IDB|archive|persist|storage|migrate)\b/i,
  '07_configuration_and_env':
    /\b(?:process\.env|import\.meta\.env|config|CONFIG|DEFAULT_|MAX_|MIN_|ratchet|featureFlag|env)\b/i,
  '08_selectors_and_inputs':
    /(?:<(?:SmartSelect|SelectSheetShell|AutocompleteSheet|DependentSelect|EditableSelect|Input|Field|select|Select|button|form)\b|onChange|onInput|querySelector|getByRole|data-testid)/i,
  '09_events_and_actions':
    /\b(?:onClick|onSubmit|bus\.emit|bus\.on|handle[A-Z][A-Za-z0-9_]*|dispatch|emit)\b/,
  '10_read_and_render':
    /(?:return\s*\(|<\s*[A-Z][A-Za-z0-9_]*|\buse[A-Z][A-Za-z0-9_]*\s*\()/,
  '11_styles_layout_and_theme':
    /(?:className=|style=|theme|rtl|ltr|flex|grid|gap-|space-|border|rounded|bg-|text-)/i,
  '12_fonts_and_typography':
    /(?:font-family|fontFamily|font-size|fontSize|font-weight|fontWeight|line-height|lineHeight|@font-face|--font|dir=)/i,
  '13_icons_labels_and_dictionary':
    /(?:<OptionIcon\b|<AppIcon\b|<svg\b|\bt\s*\(|\bdt\s*\(|ICON_KEYS|DICTIONARY|label\s*:|title\s*:)/,
  '14_errors_empty_and_edge_cases':
    /\b(?:catch|throw|Error|try\b|empty|fallback|null|undefined|isNaN|Number\.isFinite|\?\?)\b/,
  '15_security_and_sanitization':
    /\b(?:dangerouslySetInnerHTML|innerHTML|outerHTML|eval\s*\(|new Function|sanitize|escape|encodeURIComponent|token|secret|password|auth|permission|allow|deny)\b/i,
  '16_performance_and_side_effects':
    /\b(?:useMemo|useCallback|useEffect|setTimeout|setInterval|requestAnimationFrame|abort|cleanup|debounce|throttle)\b/,
  '17_tests_and_guards':
    /\b(?:describe|it|expect|vi\.|test\(|LAW-|RCA-|ratchet|guard|verify:guards)\b/,
  '18_docs_logs_and_observability':
    /(?:\/\*\*|\*\s*@|console\.(?:log|warn|error|info|debug)|logger\.|trace|audit|telemetry|metric)/i,
};

function collectFiles(rootDir: string, scopeRel: string): string[] {
  const target = path.join(rootDir, scopeRel);
  const results: string[] = [];

  if (fs.existsSync(target) && fs.statSync(target).isDirectory()) {
    const walk = (dir: string) => {
      for (const entry of fs.readdirSync(dir, { withFileTypes: true })) {
        const full = path.join(dir, entry.name);
        if (entry.isDirectory()) walk(full);
        else if (/\.(ts|tsx|css)$/.test(entry.name)) {
          results.push(full);
        }
      }
    };
    walk(target);
  }

  return results.sort();
}

export function extractScope(repoRoot: string, scopeRel: string, maxPerDim = 20): ScopeReport {
  const cleanScope = scopeRel.replace(/^\/+|\/+$/g, '');
  const files = collectFiles(repoRoot, cleanScope);

  const dimensions = Object.fromEntries(
    SCOPE_DIMENSIONS.map((dim) => [dim, [] as DimensionHit[]]),
  ) as Record<ScopeDimension, DimensionHit[]>;

  const fileSummaries = files.map((abs) => {
    const rel = path.relative(repoRoot, abs).replace(/\\/g, '/');
    const lines = fs.readFileSync(abs, 'utf8').split(/\r?\n/);

    lines.forEach((rawLine, idx) => {
      const trimmed = rawLine.trim();
      if (!trimmed || trimmed.startsWith('//')) return;

      for (const dim of SCOPE_DIMENSIONS) {
        if (dimensions[dim].length >= maxPerDim) continue;
        if (PATTERNS[dim].test(trimmed)) {
          dimensions[dim].push({
            file: rel,
            line: idx + 1,
            code: trimmed.slice(0, 160),
          });
        }
      }
    });

    return { path: rel, lines: lines.length };
  });

  return {
    scope: cleanScope,
    files: fileSummaries,
    dimensions,
  };
}

export function formatScopeReport(report: ScopeReport, maxLines = 1900): string {
  const out: string[] = [
    `=== 18-D SCOPE REPORT: ${report.scope} ===`,
    `Files (${report.files.length}):`,
    ...report.files.map((f) => `  - ${f.path} (${f.lines} lines)`),
  ];

  for (const dim of SCOPE_DIMENSIONS) {
    const hits = report.dimensions[dim];
    out.push('', `[${dim} — ${hits.length} hits]`);
    if (hits.length === 0) {
      out.push('  (none)');
    } else {
      for (const h of hits) {
        out.push(`  ${h.file}:${h.line}: ${h.code}`);
      }
    }
  }

  return out.slice(0, maxLines).join('\n');
}
