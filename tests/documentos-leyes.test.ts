/**
 * Leyes de documentos de Shitakoi (docs/LEYES-DOCUMENTOS.md): genera muestras reales del ticket
 * (texto y PDF), el remito Word y el reporte Excel, y revisa lo que se puede revisar solo.
 * Con DOCS_OUT=<carpeta> guarda las muestras para mirarlas como imagen.
 */
import { describe, expect, it } from 'vitest';
import ExcelJS from 'exceljs';
import { mkdirSync, writeFileSync } from 'node:fs';
import { join } from 'node:path';
import { generateExcel } from '../src/documents/excelGenerator';
import { generateWord } from '../src/documents/wordGenerator';
import { seed } from '../src/data/seed';
import { ticketData, ticketHtml, ticketText } from '../src/utils/ticketFormat';

const OUT = process.env.DOCS_OUT;
if (OUT) mkdirSync(OUT, { recursive: true });
const save = (name: string, data: Uint8Array | string) =>
  OUT && writeFileSync(join(OUT, name), data);
const user = { uid: 'u1', nombre: 'Ana Gómez', email: '', role: 'ADMIN' as const, createdAt: '' };
const PROHIBIDOS =
  /[\u2713\u2714\u27a4\u26a0\u2610\u2611\u2014\u2013\u2212]|[\u{1F300}-\u{1FAFF}]/u;

describe('documentos de Chema Andamios', () => {
  const s = seed();
  const o = s.obras.find((x) => x.materialesCargados.length > 2) || s.obras[0]!;
  const t = ticketData(o, s, 'Grupo Chema Construcciones', user, new Date('2026-12-20T15:00:00Z'));
  it('ticket en texto y en PDF (HTML)', () => {
    const text = ticketText(t);
    save('ticket.txt', text);
    save('ticket.html', ticketHtml(t));
    expect(text).not.toMatch(PROHIBIDOS);
    const L = text.split('\n');
    L.forEach((l, i) => {
      if (/^\d+ × /.test(l)) expect(L[i - 1], 'renglón vacío antes de «' + l + '»').toBe('');
    });
    const html = ticketHtml(t);
    expect(html).toContain('<html lang="es-AR"');
    expect(html).toMatch(/counter\(pages\)/);
  });
  it('remito Word y reporte Excel', async () => {
    const word = await generateWord(o);
    save('remito.docx', word);
    const excel = await generateExcel(s.obras, ExcelJS.Workbook);
    save('reporte.xlsx', Buffer.from(excel));
    const wb = new ExcelJS.Workbook();
    await wb.xlsx.load(excel);
    expect(wb.worksheets[0]!.name).toBe('Resumen');
    expect(wb.title).toBeTruthy();
    const ws = wb.getWorksheet('Logística')!;
    expect(ws.views[0]).toMatchObject({ state: 'frozen' });
    expect(ws.pageSetup.fitToWidth).toBe(1);
    // Fechas como fecha de verdad, con formato dd/mm/aaaa.
    let fechas = 0;
    ws.eachRow((row, n) => {
      const c = row.getCell(7);
      if (n > 2 && c.value) {
        expect(c.value instanceof Date, 'fecha de la fila ' + n).toBe(true);
        expect(c.numFmt).toBe('dd/mm/yyyy');
        fechas++;
      }
    });
    expect(fechas).toBeGreaterThan(0);
    // La columna Fecha mide lo justo para dd/mm/aaaa (no se agranda y achica la impresión).
    expect(ws.getColumn(7).width).toBeLessThanOrEqual(16);
    const r = wb.getWorksheet('Resumen')!;
    let formulas = 0;
    r.eachRow((row) => row.eachCell((c) => c.formula && formulas++));
    expect(formulas).toBeGreaterThan(0);
  });
});
