import { Cell, Employee, BulkEmployeeInput } from '../types';
import { normalizeBankId, normalizeMobile } from '@/lib/bank-id-helper';
import { STRICT_DESIGNATIONS } from '@/constants/designations';

function parseBulkRow(line: string): string[] {
  const row: string[] = [];
  let col = '';
  let inQuotes = false;
  for (let i = 0; i < line.length; i++) {
    const char = line[i];
    const nextChar = line[i + 1];
    if (char === '"') {
      if (inQuotes && nextChar === '"') {
        col += '"';
        i++;
      } else {
        inQuotes = !inQuotes;
      }
    } else if ((char === ',' || char === '\t' || char === '|' || char === ';') && !inQuotes) {
      row.push(col.trim());
      col = '';
    } else {
      col += char;
    }
  }
  row.push(col.trim());
  return row;
}

function mapDesignationFromText(rawDesig: string): string {
  const clean = (rawDesig || '').toLowerCase();
  if (clean.includes('এসপিও') || clean.includes('সিনিয়র প্রিন্সিপাল') || clean.includes('spo')) {
    return STRICT_DESIGNATIONS[0];
  }
  if (clean.includes('পিও') || clean.includes('প্রিন্সিপাল') || clean.includes('po')) {
    return STRICT_DESIGNATIONS[1];
  }
  if (
    clean.includes('এসো') ||
    clean.includes('এসও') ||
    clean.includes('so') ||
    clean.includes('সিনিয়র অফিসার') ||
    clean.includes('so-it') ||
    clean.includes('অফিসার-আইটি (এসও-আইটি)')
  ) {
    return STRICT_DESIGNATIONS[2];
  }
  return STRICT_DESIGNATIONS[3];
}

export function parseBulkEmployeesText(bulkEmpText: string): BulkEmployeeInput[] {
  const lines = bulkEmpText
    .split('\n')
    .map(line => line.trim())
    .filter(line => line.length > 0);

  if (lines.length === 0) return [];

  let hasHeader = false;
  let nameIdx = 0;
  let desigIdx = 1;
  let bankIdx = 2;
  let fileIdx = 3;
  let mobileIdx = 4;
  let cellIdx = 5;

  const firstRow = parseBulkRow(lines[0]).map(c => c.trim().toLowerCase());
  const headerMatches = firstRow.some(
    h =>
      h.includes('নাম') ||
      h.includes('name') ||
      h.includes('পদব') ||
      h.includes('designation') ||
      h.includes('ব্যাংক') ||
      h.includes('bank') ||
      h.includes('নথি') ||
      h.includes('file') ||
      h.includes('মোবাইল') ||
      h.includes('mobile') ||
      h.includes('ফোন') ||
      h.includes('phone') ||
      h.includes('সেল') ||
      h.includes('cell')
  );

  if (headerMatches) {
    hasHeader = true;
    nameIdx = firstRow.findIndex(h => h.includes('নাম') || h.includes('name'));
    desigIdx = firstRow.findIndex(h => h.includes('পদব') || h.includes('designation'));
    bankIdx = firstRow.findIndex(h => h.includes('ব্যাংক') || h.includes('bank') || h.includes('আইডি') || h.includes('id'));
    fileIdx = firstRow.findIndex(h => h.includes('নথি') || h.includes('file'));
    mobileIdx = firstRow.findIndex(h => h.includes('মোবাইল') || h.includes('mobile') || h.includes('ফোন') || h.includes('phone'));
    cellIdx = firstRow.findIndex(h => h.includes('সেল') || h.includes('cell'));
  }

  const startRowIdx = hasHeader ? 1 : 0;
  const parsed: BulkEmployeeInput[] = [];

  for (let idx = startRowIdx; idx < lines.length; idx++) {
    const line = lines[idx];
    if (!line) continue;

    let name = '';
    let designation = '';
    let bankId = '';
    let fileNo = '';
    let mobile = '';
    let cellName = '';

    const row = parseBulkRow(line);
    if (row.length === 1 && line.includes(' - ')) {
      const parts = line.split(' - ');
      name = parts[0].trim();
      designation = parts.slice(1).join(' - ').trim();
    } else if (hasHeader) {
      name = nameIdx !== -1 && row[nameIdx] ? row[nameIdx].replace(/^["']|["']$/g, '').trim() : '';
      designation = desigIdx !== -1 && row[desigIdx] ? row[desigIdx].replace(/^["']|["']$/g, '').trim() : '';
      bankId = bankIdx !== -1 && row[bankIdx] ? row[bankIdx].replace(/^["']|["']$/g, '').trim() : '';
      fileNo = fileIdx !== -1 && row[fileIdx] ? row[fileIdx].replace(/^["']|["']$/g, '').trim() : '';
      mobile = mobileIdx !== -1 && row[mobileIdx] ? row[mobileIdx].replace(/^["']|["']$/g, '').trim() : '';
      cellName = cellIdx !== -1 && row[cellIdx] ? row[cellIdx].replace(/^["']|["']$/g, '').trim() : '';
    } else {
      name = row[0] ? row[0].replace(/^["']|["']$/g, '').trim() : '';
      designation = row[1] ? row[1].replace(/^["']|["']$/g, '').trim() : '';
      bankId = row[2] ? row[2].replace(/^["']|["']$/g, '').trim() : '';
      fileNo = row[3] ? row[3].replace(/^["']|["']$/g, '').trim() : '';
      mobile = row[4] ? row[4].replace(/^["']|["']$/g, '').trim() : '';
      cellName = row[5] ? row[5].replace(/^["']|["']$/g, '').trim() : '';
    }

    if (!name) continue;

    parsed.push({
      name,
      designation: mapDesignationFromText(designation),
      bankId: normalizeBankId(bankId) || null,
      fileNo: fileNo || null,
      mobile: normalizeMobile(mobile) || null,
      cellName,
    });
  }

  return parsed;
}

export function downloadEmployeesCSV(filteredEmployees: Employee[], orderedCells: Cell[]) {
  let csvContent = '\uFEFFনাম,পদবী,ব্যাংক আইডি,নথি নং,মোবাইল নম্বর,সেল\n';
  const orderMap = new Map(orderedCells.map((c, idx) => [c.id, idx]));
  const orderedFiltered = [...filteredEmployees].sort((a, b) => {
    const idxA = orderMap.get(a.cellId) ?? 9999;
    const idxB = orderMap.get(b.cellId) ?? 9999;
    return idxA - idxB;
  });
  const seenIncharges = new Set<string>();
  orderedFiltered.forEach(emp => {
    const empKey = emp.bankId?.trim()
      ? `bank:${emp.bankId.trim().toLowerCase()}`
      : `id:${emp.id}`;
    if (emp.dutyType === 'INCHARGE') {
      if (seenIncharges.has(empKey)) return;
      seenIncharges.add(empKey);
    }
    const name = `"${emp.name.replace(/"/g, '""')}"`;
    const designation = `"${emp.designation.replace(/"/g, '""')}"`;
    const bankId = `"${(emp.bankId || '').replace(/"/g, '""')}"`;
    const fileNo = `"${(emp.fileNo || '').replace(/"/g, '""')}"`;
    const mobile = `"${(emp.mobile || '').replace(/"/g, '""')}"`;
    const cellName = `"${(emp.cell?.name || '').replace(/"/g, '""')}"`;
    csvContent += `${name},${designation},${bankId},${fileNo},${mobile},${cellName}\n`;
  });
  const blob = new Blob([csvContent], { type: 'text/csv;charset=utf-8;' });
  const url = URL.createObjectURL(blob);
  const link = document.createElement('a');
  link.setAttribute('href', url);
  link.setAttribute('download', `employees_list_${new Date().toISOString().split('T')[0]}.csv`);
  document.body.appendChild(link);
  link.click();
  document.body.removeChild(link);
}

export function downloadCellsCSV(cells: Cell[]) {
  let csvContent = '\uFEFFসেলের নাম,কর্মকর্তা সংখ্যা\n';
  cells.forEach(cell => {
    const name = `"${cell.name.replace(/"/g, '""')}"`;
    const empCount = cell._count?.employees || 0;
    csvContent += `${name},${empCount}\n`;
  });
  const blob = new Blob([csvContent], { type: 'text/csv;charset=utf-8;' });
  const url = URL.createObjectURL(blob);
  const link = document.createElement('a');
  link.setAttribute('href', url);
  link.setAttribute('download', `cells_list_${new Date().toISOString().split('T')[0]}.csv`);
  document.body.appendChild(link);
  link.click();
  document.body.removeChild(link);
}
