import { describe, it, expect } from 'vitest';
import * as ts from 'typescript';
import fs from 'fs';
import path from 'path';
import {
  getExpiryStatus,
  fileCategory,
  formatSize,
  LINKED_TYPE_LABEL,
  CATEGORY_LABEL,
  MAX_FILE_SIZE,
  validateFileContent,
  listLinkedRecordOptions,
} from '../mod/doc/store';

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
  it('enforces single-source data flow, WindowedList, and MultiSelect wiring via AST', () => {
    const indexAst = parseTsAst('src/mod/doc/index.tsx');
    const pageAst = parseTsAst('src/mod/doc/FilesPage.tsx');

    const indexData = collectIdentifiersAndStringLiterals(indexAst);
    const pageData = collectIdentifiersAndStringLiterals(pageAst);

    expect(indexData.identifiers.has('Tabs')).toBe(true);
    expect(indexData.identifiers.has('FilesPage')).toBe(true);
    expect(indexData.identifiers.has('listFiles')).toBe(true);

    expect(pageData.identifiers.has('useMultiSelect')).toBe(true);
    expect(pageData.identifiers.has('MultiSelectBar')).toBe(true);
    expect(pageData.identifiers.has('WindowedList')).toBe(true);
    expect(pageData.identifiers.has('getDocFilesConfig')).toBe(true);
    expect(pageData.jsxAttributes.has('onUpdated')).toBe(true);
  });

  it('enforces mobile long-press safety and absence of single-card action clutter in helpers.tsx via AST', () => {
    const helpersAst = parseTsAst('src/mod/doc/helpers.tsx');
    const helpersData = collectIdentifiersAndStringLiterals(helpersAst);

    expect(helpersData.identifiers.has('GridCard')).toBe(true);
    expect(helpersData.identifiers.has('ListCard')).toBe(true);
    expect(helpersData.jsxAttributes.has('onContextMenu')).toBe(true);
    expect(helpersData.identifiers.has('touchAction')).toBe(true);

    expect(helpersData.strings).not.toContain('archive_box');
    expect(helpersData.strings).not.toContain('action_delete');
  });

  it('enforces metadata editing, linked record options, and expiry tracking via AST', () => {
    const metaAst = parseTsAst('src/mod/doc/meta.ts');
    const uploadAst = parseTsAst('src/mod/doc/UploadModal.tsx');
    const previewAst = parseTsAst('src/mod/doc/PreviewModal.tsx');
    const filterAst = parseTsAst('src/shr/filter/configs/doc.tsx');

    const metaIds = collectIdentifiersAndStringLiterals(metaAst).identifiers;
    expect(metaIds.has('updateFileMeta')).toBe(true);
    expect(metaIds.has('getExpiryStatus')).toBe(true);
    expect(metaIds.has('validateFileContent')).toBe(true);
    expect(metaIds.has('listLinkedRecordOptions')).toBe(true);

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

  it('rejects corrupted binary headers and enforces 35MB limit and linked options safely', async () => {
    expect(MAX_FILE_SIZE).toBe(35 * 1024 * 1024);

    const corruptJpg = new File([new Uint8Array([0x00, 0x01, 0x02, 0x03, 0x04])], 'corrupt.jpg', {
      type: 'image/jpeg',
    });
    const jpgCheck = await validateFileContent(corruptJpg);
    expect(jpgCheck.ok).toBe(false);

    const corruptPdf = new File([new Uint8Array([0x4e, 0x4f, 0x54, 0x50, 0x44])], 'corrupt.pdf', {
      type: 'application/pdf',
    });
    const pdfCheck = await validateFileContent(corruptPdf);
    expect(pdfCheck.ok).toBe(false);

    expect(Array.isArray(listLinkedRecordOptions('flk'))).toBe(true);
    expect(listLinkedRecordOptions('none')).toEqual([]);
  });

  it('verifies core doc taxonomies and formatting helpers remain intact', () => {
    expect(fileCategory('application/pdf', 'lab.pdf')).toBe('pdf');
    expect(formatSize(0)).toBe('0 B');
    expect(Object.keys(CATEGORY_LABEL).length).toBeGreaterThanOrEqual(6);
    expect(LINKED_TYPE_LABEL.none).toBeTruthy();
  });
});
