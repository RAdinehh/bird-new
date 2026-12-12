import { describe, it, expect } from 'vitest';
import * as ts from 'typescript';
import fs from 'fs';
import path from 'path';
import { getExpiryStatus, fileCategory, formatSize, LINKED_TYPE_LABEL, CATEGORY_LABEL } from '../mod/doc/store';

const ROOT = process.cwd();

function parseTsAst(relPath: string): ts.SourceFile {
  const fullPath = path.join(ROOT, relPath);
  const code = fs.readFileSync(fullPath, 'utf8');
  const scriptKind = relPath.endsWith('.tsx') ? ts.ScriptKind.TSX : ts.ScriptKind.TS;
  return ts.createSourceFile(relPath, code, ts.ScriptTarget.Latest, true, scriptKind);
}

function collectIdentifiersAndStringLiterals(sf: ts.SourceFile): {
  identifiers: Set<string>;
  strings: string[];
  jsxAttributes: Set<string>;
} {
  const identifiers = new Set<string>();
  const strings: string[] = [];
  const jsxAttributes = new Set<string>();

  function visit(node: ts.Node) {
    if (ts.isIdentifier(node)) {
      identifiers.add(node.text);
    } else if (ts.isStringLiteral(node) || ts.isNoSubstitutionTemplateLiteral(node)) {
      strings.push(node.text);
    } else if (ts.isJsxAttribute(node)) {
      jsxAttributes.add(node.name.text);
    }
    ts.forEachChild(node, visit);
  }

  visit(sf);
  return { identifiers, strings, jsxAttributes };
}

describe('Doc Module Strict AST & Behavioral Regression Lock', () => {
  it('enforces single-source data flow and MultiSelect wiring in index.tsx and FilesPage.tsx via AST', () => {
    const indexAst = parseTsAst('src/mod/doc/index.tsx');
    const pageAst = parseTsAst('src/mod/doc/FilesPage.tsx');

    const indexData = collectIdentifiersAndStringLiterals(indexAst);
    const pageData = collectIdentifiersAndStringLiterals(pageAst);

    expect(indexData.identifiers.has('Tabs')).toBe(true);
    expect(indexData.identifiers.has('FilesPage')).toBe(true);
    expect(indexData.identifiers.has('listFiles')).toBe(true);

    expect(pageData.identifiers.has('useMultiSelect')).toBe(true);
    expect(pageData.identifiers.has('MultiSelectBar')).toBe(true);
    expect(pageData.identifiers.has('getDocFilesConfig')).toBe(true);
    expect(pageData.jsxAttributes.has('onUpdated')).toBe(true);
  });

  it('enforces mobile long-press safety, selection aura, and absence of single-card action clutter in helpers.tsx via AST', () => {
    const helpersAst = parseTsAst('src/mod/doc/helpers.tsx');
    const helpersData = collectIdentifiersAndStringLiterals(helpersAst);

    expect(helpersData.identifiers.has('GridCard')).toBe(true);
    expect(helpersData.identifiers.has('ListCard')).toBe(true);
    expect(helpersData.jsxAttributes.has('onContextMenu')).toBe(true);
    expect(helpersData.identifiers.has('touchAction')).toBe(true);

    // Ensure single-card action icons (archive_box / action_delete) are not rendered as inline card buttons
    expect(helpersData.strings).not.toContain('archive_box');
    expect(helpersData.strings).not.toContain('action_delete');
  });

  it('enforces metadata editing & expiry tracking in store.ts, UploadModal.tsx, PreviewModal.tsx, and doc filter config', () => {
    const storeAst = parseTsAst('src/mod/doc/store.ts');
    const uploadAst = parseTsAst('src/mod/doc/UploadModal.tsx');
    const previewAst = parseTsAst('src/mod/doc/PreviewModal.tsx');
    const filterAst = parseTsAst('src/shr/filter/configs/doc.tsx');

    expect(collectIdentifiersAndStringLiterals(storeAst).identifiers.has('updateFileMeta')).toBe(true);
    expect(collectIdentifiersAndStringLiterals(storeAst).identifiers.has('getExpiryStatus')).toBe(true);
    expect(collectIdentifiersAndStringLiterals(uploadAst).identifiers.has('DatePicker')).toBe(true);
    expect(collectIdentifiersAndStringLiterals(previewAst).identifiers.has('DatePicker')).toBe(true);
    expect(collectIdentifiersAndStringLiterals(previewAst).strings).not.toContain('ویرایش');
    expect(collectIdentifiersAndStringLiterals(filterAst).strings).toContain('expiryStatus');
  });

  it('verifies getExpiryStatus behavior across expired, expiring, valid, and missing dates', () => {
    const now = new Date('2026-12-12T00:00:00.000Z').getTime();
    expect(getExpiryStatus(undefined, now)).toBe('none');
    expect(getExpiryStatus('', now)).toBe('none');
    expect(getExpiryStatus('2026-12-01', now)).toBe('expired');
    expect(getExpiryStatus('2026-12-25', now)).toBe('expiring');
    expect(getExpiryStatus('2027-06-01', now)).toBe('valid');
    expect(getExpiryStatus('2026/12/20', now)).toBe('expiring');
  });

  it('verifies core doc taxonomies and formatting helpers remain intact', () => {
    expect(fileCategory('application/pdf', 'lab.pdf')).toBe('pdf');
    expect(formatSize(0)).toBe('0 B');
    expect(Object.keys(CATEGORY_LABEL).length).toBeGreaterThanOrEqual(6);
    expect(LINKED_TYPE_LABEL.none).toBeTruthy();
  });
});
