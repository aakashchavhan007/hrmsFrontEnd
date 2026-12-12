import * as XLSX from 'xlsx';
import { TableElement } from './TableElement';

const getFileName = (name: string) => {
  const timeSpan = new Date().toISOString().replace(/[:.]/g, '-');
  const cleanName = (name || 'ExportResult').replace(/[:\\\/\?\*\[\]]/g, '_');
  const sheetName = cleanName.substring(0, 30);
  const fileName = `${cleanName}-${timeSpan}`;
  return {
    sheetName,
    fileName,
  };
};

export class TableExportUtil {
  static exportToExcel(arr: any[], name: string) {
    try {
      const { sheetName, fileName } = getFileName(name);

      const wb = XLSX.utils.book_new();
      const ws = XLSX.utils.json_to_sheet(arr);
      XLSX.utils.book_append_sheet(wb, ws, sheetName);

      const excelBuffer: any = XLSX.write(wb, { bookType: 'xlsx', type: 'array' });
      const blob = new Blob([excelBuffer], {
        type: 'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet',
      });

      const link = document.createElement('a');
      const url = URL.createObjectURL(blob);
      link.href = url;
      link.download = `${fileName}.xlsx`;
      document.body.appendChild(link);
      link.click();
      document.body.removeChild(link);
      setTimeout(() => URL.revokeObjectURL(url), 1000);
    } catch (err) {
      console.error('TableExportUtil exportToExcel error:', err);
      try {
        const wb = XLSX.utils.book_new();
        const ws = XLSX.utils.json_to_sheet(arr);
        XLSX.utils.book_append_sheet(wb, ws, 'DailyReport');
        XLSX.writeFile(wb, `${(name || 'DailyReport').substring(0, 25)}.xlsx`);
      } catch (fallbackErr) {
        console.error('Fallback export error:', fallbackErr);
      }
    }
  }
}

