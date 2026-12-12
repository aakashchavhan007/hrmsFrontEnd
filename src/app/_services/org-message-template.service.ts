import { HttpClient } from '@angular/common/http';
import { Injectable } from '@angular/core';
import { environment } from 'environments/environment';
import { Observable, of } from 'rxjs';
import { catchError } from 'rxjs/operators';

export interface OrgMessageTemplate {
  id?: number;
  organizationId: number;
  channelType: 'WHATSAPP' | 'EMAIL' | 'SMS';
  templateType: string; // e.g. 'REPORT_SHARE'
  subject?: string;
  templateBody: string;
  description?: string;
  activeFlag?: string;
}

@Injectable({
  providedIn: 'root'
})
export class OrgMessageTemplateService {

  constructor(private http: HttpClient) {}

  /**
   * Fetch organization-specific template for channel & type.
   * If not configured on backend, returns default template with fallback.
   */
  getTemplate(
    organizationId: number | string,
    channelType: 'WHATSAPP' | 'EMAIL',
    templateType: string = 'REPORT_SHARE'
  ): Observable<OrgMessageTemplate | null> {
    if (!organizationId) {
      return of(this.getDefaultTemplate(Number(organizationId) || 0, channelType, templateType));
    }

    const url = `${environment.apiUrl}/api/orgMessageTemplate/getByOrgAndChannelAndType?organizationId=${organizationId}&channelType=${channelType}&templateType=${templateType}`;
    return this.http.get<OrgMessageTemplate>(url).pipe(
      catchError((err) => {
        console.warn('Could not load org message template from backend, using default fallback:', err);
        return of(this.getDefaultTemplate(Number(organizationId), channelType, templateType));
      })
    );
  }

  /**
   * Save or update organization template
   */
  saveTemplate(payload: OrgMessageTemplate): Observable<any> {
    const url = `${environment.apiUrl}/api/orgMessageTemplate/save`;
    return this.http.post<any>(url, payload);
  }

  /**
   * Get all templates configured for an organization
   */
  getAllByOrganization(organizationId: number | string): Observable<OrgMessageTemplate[]> {
    const url = `${environment.apiUrl}/api/orgMessageTemplate/getAllByOrganization?organizationId=${organizationId}`;
    return this.http.get<OrgMessageTemplate[]>(url).pipe(
      catchError(() => of([]))
    );
  }

  /**
   * Helper utility to replace dynamic tokens in template text
   */
  renderTemplate(templateText: string, data: Record<string, string>): string {
    if (!templateText) return '';
    let rendered = templateText;
    for (const [key, value] of Object.entries(data)) {
      const regex = new RegExp(`\\{${key}\\}`, 'gi');
      rendered = rendered.replace(regex, value ?? '');
    }
    return rendered;
  }

  /**
   * Fallback defaults when template is not yet customized in database
   */
  getDefaultTemplate(
    organizationId: number,
    channelType: 'WHATSAPP' | 'EMAIL',
    templateType: string = 'REPORT_SHARE'
  ): OrgMessageTemplate {
    if (channelType === 'WHATSAPP') {
      return {
        organizationId,
        channelType: 'WHATSAPP',
        templateType,
        description: 'Default WhatsApp Report Share Template',
        templateBody:
`*{organizationName}*

Dear *{patientName}*,
Your test report for *{testNames}* is ready.
Accession No: {accessionNo}
Date: {date}

📥 *Download / View Official PDF Report:*
{downloadUrl}

Thank you!`
      };
    } else {
      return {
        organizationId,
        channelType: 'EMAIL',
        templateType,
        subject: 'Lab Test Report - {patientName} ({testNames})',
        description: 'Default Email Report Share Template',
        templateBody:
`Dear {patientName},

Please find your lab test report for {testNames} attached.

Accession No: {accessionNo}
Date: {date}

Thank you,
{organizationName}`
      };
    }
  }
}
