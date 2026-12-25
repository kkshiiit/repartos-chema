import {
  Document,
  Packer,
  Paragraph,
  TextRun,
  Table,
  TableRow,
  TableCell,
  WidthType,
  BorderStyle,
  AlignmentType,
} from 'docx';
import type { ObraCard } from '../types';
import { isCalendarDate } from '../utils/retirementCalendar';
import { formatDate } from '../utils/formatters';

// Rojo de la marca (docs/LEYES-DOCUMENTOS.md: los mismos colores en el ticket, el remito y la planilla).
const ROJO = 'C8102E';
export function remitoDocument(o: ObraCard) {
  const border = { style: BorderStyle.SINGLE, size: 4, color: 'D5DBE3' };
  const cell = (text: string, header = false, right = false) =>
    new TableCell({
      children: [
        new Paragraph({
          alignment: right ? AlignmentType.RIGHT : AlignmentType.LEFT,
          children: [
            new TextRun({ text, bold: header, color: header ? 'FFFFFF' : '0F172A', size: 21 }),
          ],
        }),
      ],
      shading: header ? { fill: ROJO } : undefined,
      margins: { top: 110, bottom: 110, left: 120, right: 120 },
      borders: { top: border, bottom: border, left: border, right: border },
    });
  return new Document({
    creator: 'Grupo Chema Construcciones',
    title: `Remito · ${o.clienteNombre}`,
    subject: 'Remito de materiales',
    description: 'Hecho con Chema Andamios, una app de Shitakoi',
    styles: {
      default: {
        document: { run: { font: 'Calibri', size: 22 }, paragraph: { spacing: { after: 140 } } },
        heading1: {
          run: { font: 'Calibri', size: 30, bold: true, color: '15191E' },
          paragraph: { spacing: { before: 120, after: 200 } },
        },
      },
    },
    sections: [
      {
        properties: { page: { margin: { top: 900, bottom: 900, left: 850, right: 850 } } },
        children: [
          new Paragraph({
            children: [
              new TextRun({ text: 'GRUPO CHEMA', bold: true, size: 38, color: ROJO }),
              new TextRun({ text: '  CONSTRUCCIONES', size: 22, color: '334155' }),
            ],
          }),
          new Paragraph({ text: 'Remito de materiales', heading: 'Heading1' }),
          new Paragraph(`Cliente: ${o.clienteNombre}`),
          new Paragraph(`Destino: ${o.direccion} · ${o.localidadBarrio}`),
          new Paragraph(
            `Entrega prevista: ${formatDate(o.fechaEntrega)}  ·  Retiro estimado: ${isCalendarDate(o.fechaRetiroEstimada) ? formatDate(o.fechaRetiroEstimada) : 'Sin fecha de retiro'}`,
          ),
          new Paragraph(
            `Entrega efectiva: ${o.fechaEntregaEfectiva ? formatDate(o.fechaEntregaEfectiva) : 'Sin registro separado'}`,
          ),
          new Table({
            width: { size: 100, type: WidthType.PERCENTAGE },
            rows: [
              new TableRow({
                tableHeader: true,
                cantSplit: true,
                children: ['Material', 'Medida', 'Cantidad', 'Detalle / Apodo'].map((v, i) =>
                  cell(v, true, i === 2),
                ),
              }),
              ...o.materialesCargados.map(
                (m) =>
                  new TableRow({
                    children: [
                      cell(m.nombre),
                      cell(m.medida || '—'),
                      cell(String(m.cantidad), false, true),
                      cell(m.apodo || '—'),
                    ],
                  }),
              ),
            ],
          }),
          new Paragraph({
            text: `Responsables del flete: ${o.entregadoPor?.join(', ') || 'Por asignar'}`,
            spacing: { before: 350, after: 350 },
          }),
          new Paragraph(
            'Se deja constancia de la recepción de los materiales detallados en este remito.',
          ),
          new Paragraph({
            text: 'ACLARACIÓN Y FIRMA DE RECIBIDO',
            spacing: { before: 400, after: 600 },
          }),
          new Paragraph(`Recibió: ${o.recibidoPor || 'Sin registrar'}`),
          new Paragraph('Firma: ______________________________________________'),
          new Paragraph('Aclaración: __________________________________________'),
          new Paragraph('Documento: __________________  Fecha: _________________'),
          new Paragraph({
            alignment: AlignmentType.CENTER,
            spacing: { before: 500 },
            children: [
              new TextRun({
                text: 'Hecho con Chema Andamios, una app de Shitakoi · Registro logístico interno',
                color: '64748B',
                size: 18,
              }),
            ],
          }),
        ],
      },
    ],
  });
}
export const generateWord = (o: ObraCard) => Packer.toBuffer(remitoDocument(o));
