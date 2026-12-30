import {
  AlignmentType,
  BorderStyle,
  Document,
  Packer,
  Paragraph,
  Table,
  TableCell,
  TableRow,
  TextRun,
  UnderlineType,
  VerticalAlign,
  WidthType,
  convertInchesToTwip,
} from 'docx';
import { toBanglaDigits } from './bengali-converter';
import { formatFileNoToBangla } from './file-no-helper';
import {
  TrainingDurationMode,
  TrainingExpenseType,
  TrainingLocationType,
  TrainingMode,
  TrainingScope,
  buildTrainingDateSummaryText,
  buildTrainingOfficeLocationText,
  buildTrainingSubjectLine,
  calculateTrainingBillSummary,
  formatApplicantCleanDesignation,
  formatApplicantDisplayName,
  formatTrainingSlashDateBn,
  resolveExpenseDescriptionLabel,
  stripWrappingQuotes,
} from './training-bill';

export interface TrainingBillDocxData {
  trainingMode: TrainingMode;
  trainingScope: TrainingScope;
  departmentName: string;
  locationType: TrainingLocationType;
  customLocation?: string | null;
  trainingTopic: string;
  refNo: string;
  refDate: string;
  durationMode: TrainingDurationMode;
  startDate: string;
  endDate: string;
  workingDays: number;
  expenseType: TrainingExpenseType;
  customExpenseLabel?: string | null;
  dailyRate: number;
  signatureDate: string;
  applicantName: string;
  applicantDesignation: string;
  applicantBankId: string;
  applicantFileNo?: string | null;
}

const FONT_NAME = 'SolaimanLipi';

function cellBorderConfig() {
  const single = { style: BorderStyle.SINGLE, size: 6, color: '000000' };
  return { top: single, bottom: single, left: single, right: single };
}

export async function generateTrainingBillDocxBlob(data: TrainingBillDocxData): Promise<Blob> {
  const venueLabel = buildTrainingOfficeLocationText({
    trainingScope: data.trainingScope,
    departmentName: data.departmentName,
    locationType: data.locationType,
    customLocation: data.customLocation,
  });

  const subjectBody = buildTrainingSubjectLine({
    trainingMode: data.trainingMode,
    trainingScope: data.trainingScope,
    departmentName: data.departmentName,
    locationType: data.locationType,
    customLocation: data.customLocation,
    trainingTopic: data.trainingTopic,
  });

  const dateSummaryText = buildTrainingDateSummaryText({
    durationMode: data.durationMode,
    startDate: data.startDate,
    endDate: data.endDate,
    workingDays: data.workingDays,
  });

  const topicClean = stripWrappingQuotes(data.trainingTopic) || 'ট্রেইনিং বিষয়';
  const refNoClean = stripWrappingQuotes(data.refNo) || 'সূত্র নং';
  const refDateBn = formatTrainingSlashDateBn(data.refDate);
  const trainingTypeWord = data.trainingMode === 'ONLINE' ? 'অনলাইন ট্রেইনিং' : 'ট্রেইনিং';

  const expenseLabel = resolveExpenseDescriptionLabel(data.expenseType, data.customExpenseLabel);
  const calc = calculateTrainingBillSummary(data.dailyRate, data.durationMode === 'SINGLE' ? 1 : data.workingDays);

  const displayName = formatApplicantDisplayName(data.applicantName);
  const displayDesig = formatApplicantCleanDesignation(data.applicantDesignation);
  const bankIdBn = toBanglaDigits(data.applicantBankId || '-');
  const fileNoBn = data.applicantFileNo ? formatFileNoToBangla(data.applicantFileNo) : '-';
  const sigDateBn = formatTrainingSlashDateBn(data.signatureDate);

  const tableBorders = cellBorderConfig();

  const headerRun = (text: string, bold = false, size = 22) =>
    new TextRun({ text, font: FONT_NAME, bold, size, color: '000000' });

  const table = new Table({
    width: { size: 100, type: WidthType.PERCENTAGE },
    rows: [
      new TableRow({
        tableHeader: true,
        children: [
          new TableCell({
            width: { size: 18, type: WidthType.PERCENTAGE },
            borders: tableBorders,
            verticalAlign: VerticalAlign.CENTER,
            children: [new Paragraph({ alignment: AlignmentType.CENTER, children: [headerRun('তারিখ', true, 20)] })],
          }),
          new TableCell({
            width: { size: 22, type: WidthType.PERCENTAGE },
            borders: tableBorders,
            verticalAlign: VerticalAlign.CENTER,
            children: [
              new Paragraph({
                alignment: AlignmentType.CENTER,
                children: [headerRun('অফিস/কার্যালয়/শাখা/\nস্থানের নাম', true, 20)],
              }),
            ],
          }),
          new TableCell({
            width: { size: 32, type: WidthType.PERCENTAGE },
            borders: tableBorders,
            verticalAlign: VerticalAlign.CENTER,
            children: [
              new Paragraph({ alignment: AlignmentType.CENTER, children: [headerRun('সম্পাদিত কাজের বিবরণ', true, 20)] }),
            ],
          }),
          new TableCell({
            width: { size: 12, type: WidthType.PERCENTAGE },
            borders: tableBorders,
            verticalAlign: VerticalAlign.CENTER,
            children: [new Paragraph({ alignment: AlignmentType.CENTER, children: [headerRun('খরচের বিবরণ', true, 20)] })],
          }),
          new TableCell({
            width: { size: 16, type: WidthType.PERCENTAGE },
            borders: tableBorders,
            verticalAlign: VerticalAlign.CENTER,
            children: [
              new Paragraph({
                alignment: AlignmentType.CENTER,
                children: [headerRun('খরচের পরিমান\n(যাওয়া ও আসা)\n(টাকা)', true, 20)],
              }),
            ],
          }),
        ],
      }),
      new TableRow({
        children: [
          new TableCell({
            borders: tableBorders,
            verticalAlign: VerticalAlign.CENTER,
            children: [new Paragraph({ alignment: AlignmentType.CENTER, children: [headerRun(dateSummaryText, false, 20)] })],
          }),
          new TableCell({
            borders: tableBorders,
            verticalAlign: VerticalAlign.CENTER,
            children: [new Paragraph({ alignment: AlignmentType.CENTER, children: [headerRun(venueLabel, false, 20)] })],
          }),
          new TableCell({
            borders: tableBorders,
            verticalAlign: VerticalAlign.CENTER,
            children: [
              new Paragraph({ alignment: AlignmentType.CENTER, children: [headerRun(`“${topicClean}”`, true, 20)] }),
              new Paragraph({
                alignment: AlignmentType.CENTER,
                children: [
                  new TextRun({
                    text: 'সূত্র নং-',
                    font: FONT_NAME,
                    size: 20,
                    underline: { type: UnderlineType.SINGLE },
                    color: '000000',
                  }),
                ],
              }),
              new Paragraph({ alignment: AlignmentType.CENTER, children: [headerRun(`“${refNoClean}”`, false, 20)] }),
              new Paragraph({
                alignment: AlignmentType.CENTER,
                children: [
                  headerRun(`তারিখঃ ${refDateBn} ইং`, true, 20),
                  headerRun(` শীর্ষক ${trainingTypeWord} এ অংশগ্রহণের জন্য যাতায়াত বাবদ খরচ।`, false, 20),
                ],
              }),
            ],
          }),
          new TableCell({
            borders: tableBorders,
            verticalAlign: VerticalAlign.CENTER,
            children: [new Paragraph({ alignment: AlignmentType.CENTER, children: [headerRun(expenseLabel, false, 20)] })],
          }),
          new TableCell({
            borders: tableBorders,
            verticalAlign: VerticalAlign.CENTER,
            children: [
              new Paragraph({
                alignment: AlignmentType.CENTER,
                children: [headerRun(`${calc.rateBn} x ${calc.daysBn} = ${calc.totalBn}/-`, false, 20)],
              }),
              new Paragraph({
                alignment: AlignmentType.CENTER,
                children: [headerRun(`(${calc.totalWordsBn}) টাকা`, false, 20)],
              }),
            ],
          }),
        ],
      }),
    ],
  });

  const doc = new Document({
    sections: [
      {
        properties: {
          page: {
            size: {
              width: convertInchesToTwip(8.27),
              height: convertInchesToTwip(11.69),
            },
            margin: {
              top: convertInchesToTwip(0.7),
              bottom: convertInchesToTwip(0.7),
              left: convertInchesToTwip(0.85),
              right: convertInchesToTwip(0.75),
            },
          },
        },
        children: [
          new Paragraph({ alignment: AlignmentType.CENTER, children: [headerRun('অনলাইন ব্যাংকিং ডিপার্টমেন্ট', true, 26)] }),
          new Paragraph({ alignment: AlignmentType.CENTER, children: [headerRun('জনতা ব্যাংক পিএলসি.', false, 22)] }),
          new Paragraph({
            alignment: AlignmentType.CENTER,
            spacing: { after: 280 },
            children: [headerRun('প্রধান কার্যালয়, ঢাকা-১০০০।', false, 22)],
          }),
          new Paragraph({
            alignment: AlignmentType.LEFT,
            spacing: { after: 240 },
            children: [
              headerRun('বিষয়ঃ ', true, 22),
              new TextRun({
                text: subjectBody,
                font: FONT_NAME,
                bold: true,
                size: 22,
                underline: { type: UnderlineType.SINGLE },
                color: '000000',
              }),
            ],
          }),
          new Paragraph({
            alignment: AlignmentType.LEFT,
            spacing: { after: 120 },
            children: [headerRun('যাতায়াত বিলঃ', false, 22)],
          }),
          table,
          new Paragraph({
            alignment: AlignmentType.RIGHT,
            spacing: { before: 420, after: 480 },
            children: [
              new TextRun({
                text: 'স্বাক্ষরঃ',
                font: FONT_NAME,
                size: 22,
                underline: { type: UnderlineType.SINGLE },
                color: '000000',
              }),
            ],
          }),
          new Paragraph({ alignment: AlignmentType.RIGHT, children: [headerRun(`(${displayName})`, false, 21)] }),
          new Paragraph({ alignment: AlignmentType.RIGHT, children: [headerRun(`${displayDesig},`, false, 21)] }),
          new Paragraph({ alignment: AlignmentType.RIGHT, children: [headerRun(`ব্যাংক আইডি-${bankIdBn}`, false, 21)] }),
          new Paragraph({ alignment: AlignmentType.RIGHT, children: [headerRun(`ব্যক্তিগত নথি নং-${fileNoBn}`, false, 21)] }),
          new Paragraph({ alignment: AlignmentType.RIGHT, children: [headerRun('অনলাইন ব্যাংকিং ডিপার্টমেন্ট,', false, 21)] }),
          new Paragraph({ alignment: AlignmentType.RIGHT, children: [headerRun('জনতা ব্যাংক পিএলসি.', false, 21)] }),
          new Paragraph({
            alignment: AlignmentType.RIGHT,
            spacing: { after: 360 },
            children: [headerRun(`তারিখঃ ${sigDateBn} ইং`, false, 21)],
          }),
          new Paragraph({
            alignment: AlignmentType.LEFT,
            children: [
              headerRun(
                `${expenseLabel} মোট ${calc.totalBn}/- (${calc.totalWordsBn}) টাকা পরিশোধের জন্য সুপারিশ করা হলো।`,
                false,
                22
              ),
            ],
          }),
        ],
      },
    ],
  });

  return await Packer.toBlob(doc);
}
