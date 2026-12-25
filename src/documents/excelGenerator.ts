import type ExcelJS from 'exceljs';
import type { ObraCard } from '../types';
import { businessDate } from '../domain/rules';
import { obraPresentationStatus } from '../utils/listPresentation';
// Rojo de la marca, el mismo del ticket y el remito (docs/LEYES-DOCUMENTOS.md).
const ROJO = 'FFC8102E';
const FONT = 'Calibri';
const thin = { style: 'thin' as const, color: { argb: 'FFD5DBE3' } };
const isoToDate = (iso: string) =>
  /^\d{4}-\d{2}-\d{2}$/.test(iso || '')
    ? new Date(Date.UTC(+iso.slice(0, 4), +iso.slice(5, 7) - 1, +iso.slice(8, 10)))
    : null;
const print = (title: string, headRow: number) => ({
  views: [{ state: 'frozen' as const, ySplit: headRow, showGridLines: false }],
  pageSetup: {
    paperSize: 9,
    orientation: 'landscape' as const,
    fitToPage: true,
    fitToWidth: 1,
    fitToHeight: 0,
    printTitlesRow: `${headRow}:${headRow}`,
    margins: { left: 0.5, right: 0.5, top: 0.6, bottom: 0.6, header: 0.3, footer: 0.3 },
  },
  headerFooter: {
    oddFooter: `&L&8${title} · Hecho con Chema Andamios, una app de Shitakoi&R&8Página &P de &N`,
  },
});

export async function generateExcel(obras: ObraCard[], Workbook: typeof ExcelJS.Workbook) {
  const workbook = new Workbook();
  workbook.creator = 'Grupo Chema Construcciones';
  workbook.lastModifiedBy = 'Chema Andamios';
  workbook.title = 'Reporte logístico · Grupo Chema Construcciones';
  workbook.subject = 'Reporte logístico';
  workbook.company = 'Grupo Chema Construcciones';
  workbook.description = 'Hecho con Chema Andamios, una app de Shitakoi';
  workbook.created = workbook.modified = new Date();
  // La hoja Resumen va primero; se llena al final porque cuenta sobre la hoja Logística.
  const resumen = workbook.addWorksheet('Resumen', print('Resumen', 3));
  const sheet = workbook.addWorksheet('Logística', print('Reporte logístico', 2));
  sheet.mergeCells('A1:G1');
  const title = sheet.getCell('A1');
  title.value = 'Reporte logístico · Grupo Chema Construcciones';
  title.font = { name: FONT, bold: true, size: 14, color: { argb: 'FFFFFFFF' } };
  title.fill = { type: 'pattern', pattern: 'solid', fgColor: { argb: ROJO } };
  title.alignment = { vertical: 'middle', horizontal: 'left', indent: 1 };
  sheet.getRow(1).height = 35;
  sheet.addRow([
    'Cliente',
    'Obra/Dirección',
    'Estado',
    'Materiales Entregados',
    'Faltantes',
    'Responsables',
    'Fecha',
  ]);
  sheet.getRow(2).eachCell((c) => {
    c.font = { name: FONT, bold: true, color: { argb: 'FF15191E' } };
    c.fill = { type: 'pattern', pattern: 'solid', fgColor: { argb: 'FFF2F3F5' } };
    c.border = { bottom: { style: 'medium', color: { argb: 'FF15191E' } } };
    c.alignment = { vertical: 'middle', horizontal: 'left', indent: 1 };
  });
  sheet.getRow(2).height = 25;
  const today = businessDate();
  for (const o of obras) {
    const status = obraPresentationStatus(o, today);
    const row = sheet.addRow([
      o.clienteNombre,
      `${o.direccion}, ${o.localidadBarrio}`,
      status.label,
      o.materialesCargados
        .map(
          (m) => `${m.cantidad} × ${m.nombre} ${m.medida || ''}${m.apodo ? ` (${m.apodo})` : ''}`,
        )
        .join('\n'),
      o.faltantesRegistrados
        ?.map(
          (f) =>
            `${f.cantidad - f.recuperado} × ${f.itemNombre} · ${f.tipo === 'DANADO' ? 'Dañado' : 'Perdido'}`,
        )
        .join('\n') || 'Sin faltantes',
      `Entrega: ${o.entregadoPor?.join(', ') || 'Por asignar'}\nRetiro: ${o.retiradoPor?.join(', ') || 'Por asignar'}`,
      isoToDate(o.fechaEntrega) ?? o.fechaEntrega,
    ]);
    row.alignment = { wrapText: true, vertical: 'top', indent: 1 };
    row.font = { name: FONT, size: 11 };
    row.getCell(7).numFmt = 'dd/mm/yyyy';
    row.getCell(7).alignment = { vertical: 'top', horizontal: 'left', indent: 1 };
    row.eachCell({ includeEmpty: true }, (c) => (c.border = { bottom: thin }));
    row.height = Math.max(36, 17 * (o.materialesCargados.length + 1));
    row.getCell(3).fill = {
      type: 'pattern',
      pattern: 'solid',
      fgColor: {
        argb:
          (
            {
              VERDE: 'FFDCFCE7',
              AMARILLO: 'FFFEF08A',
              ROJO: 'FFFEE2E2',
              PENDIENTE: 'FFEDE9FE',
              RETIRADO: 'FFE2E8F0',
              REINGRESADO: 'FFE2E8F0',
              SIN_FECHA: 'FFE2E8F0',
            } as Record<string, string>
          )[status.key] || 'FFE2E8F0',
      },
    };
  }
  sheet.columns.forEach((col, index) => {
    let max = [20, 30, 15, 34, 26, 25, 14][index] || 15;
    col.eachCell?.({ includeEmpty: false }, (cell, row) => {
      // Las fechas se miden como se ven (dd/mm/aaaa), no por el texto largo del objeto Date.
      if (row > 1 && !(cell.value instanceof Date))
        max = Math.max(
          max,
          ...String(cell.value || '')
            .split('\n')
            .map((t) => t.length + 2),
        );
    });
    col.width = Math.min(max, index === 3 ? 55 : 42);
  });
  sheet.autoFilter = { from: 'A2', to: `G${Math.max(2, sheet.rowCount)}` };

  // Resumen: cuántas obras hay en cada estado, con fórmulas que cuentan en la hoja Logística.
  const last = Math.max(3, sheet.rowCount);
  resumen.columns = [{ width: 34 }, { width: 14 }];
  resumen.getCell('A1').value = 'Resumen · Grupo Chema Construcciones';
  resumen.getCell('A1').font = { name: FONT, bold: true, size: 14 };
  resumen.getRow(3).values = ['Estado', 'Obras'];
  resumen.getRow(3).eachCell((c, i) => {
    c.font = { name: FONT, bold: true };
    c.fill = { type: 'pattern', pattern: 'solid', fgColor: { argb: 'FFF2F3F5' } };
    c.border = { bottom: { style: 'medium', color: { argb: 'FF15191E' } } };
    c.alignment = { horizontal: i === 2 ? 'right' : 'left', indent: i === 2 ? 0 : 1 };
  });
  const labels = [...new Set(obras.map((o) => obraPresentationStatus(o, today).label))];
  labels.forEach((label, i) => {
    const r = resumen.getRow(4 + i);
    r.getCell(1).value = label;
    r.getCell(2).value = {
      formula: `COUNTIF('Logística'!C3:C${last},A${4 + i})`,
      result: obras.filter((o) => obraPresentationStatus(o, today).label === label).length,
    };
    r.font = { name: FONT, size: 11 };
    r.getCell(1).alignment = { indent: 1 };
    r.eachCell((c) => (c.border = { bottom: thin }));
  });
  const tot = resumen.getRow(4 + labels.length);
  tot.getCell(1).value = 'Total de obras';
  tot.getCell(2).value = { formula: `SUM(B4:B${3 + labels.length})`, result: obras.length };
  tot.font = { name: FONT, bold: true };
  tot.getCell(1).alignment = { indent: 1 };
  tot.eachCell((c) => (c.border = { top: { style: 'medium', color: { argb: ROJO } } }));
  resumen.getCell(`A${6 + labels.length}`).value = 'Hecho con Chema Andamios, una app de Shitakoi';
  resumen.getCell(`A${6 + labels.length}`).font = {
    name: FONT,
    size: 9,
    color: { argb: 'FF5C6573' },
  };
  return workbook.xlsx.writeBuffer();
}
