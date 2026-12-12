import { HttpParams } from '@angular/common/http';
import { MatDateFormats } from '@angular/material/core';

export function buildHttpParams(event: any): HttpParams {
  return Object.entries(event).reduce((acc, [key, value]) => {
    if (value !== undefined && value !== null) {
      return acc.set(key, String(value));
    }
    return acc;
  }, new HttpParams());
}



export const MY_DATE_FORMATS: MatDateFormats = {
  parse: {
    dateInput: 'DD-MM-YYYY',
  },
  display: {
    dateInput: 'DD-MM-YYYY',
    monthYearLabel: 'MMM YYYY',
    dateA11yLabel: 'DD-MM-YYYY',
    monthYearA11yLabel: 'MMMM YYYY',
  },
};
