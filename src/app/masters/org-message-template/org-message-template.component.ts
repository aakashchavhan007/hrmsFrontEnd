import { Component, OnInit, ChangeDetectorRef } from '@angular/core';
import { CommonModule } from '@angular/common';
import { FormsModule } from '@angular/forms';
import { MatIconModule } from '@angular/material/icon';
import { MatButtonModule } from '@angular/material/button';
import { MatTabsModule } from '@angular/material/tabs';
import { MatSelectModule } from '@angular/material/select';
import { MatFormFieldModule } from '@angular/material/form-field';
import { MatTooltipModule } from '@angular/material/tooltip';
import { OrgMessageTemplateService, OrgMessageTemplate } from 'app/_services/org-message-template.service';
import { SnackbarMessageService } from 'app/_services/snackbar-message.service';
import { MasterServiceService } from 'app/masters/_service/master-service.service';
import moment from 'moment';

@Component({
  selector: 'app-org-message-template',
  standalone: true,
  imports: [
    CommonModule,
    FormsModule,
    MatIconModule,
    MatButtonModule,
    MatTabsModule,
    MatSelectModule,
    MatFormFieldModule,
    MatTooltipModule
  ],
  templateUrl: './org-message-template.component.html',
  styleUrls: ['./org-message-template.component.scss']
})
export class OrgMessageTemplateComponent implements OnInit {

  organizationList: any[] = [];
  selectedOrgId: number = 1;
  selectedOrgName: string = 'Spandan Diagnostic Center';
  activeTab: 'WHATSAPP' | 'EMAIL' = 'WHATSAPP';
  isLoading: boolean = false;
  isSaving: boolean = false;

  // WhatsApp Model
  whatsappTemplate: OrgMessageTemplate = {
    organizationId: 1,
    channelType: 'WHATSAPP',
    templateType: 'REPORT_SHARE',
    templateBody: '',
    description: 'WhatsApp Report Share Template'
  };

  // Email Model
  emailTemplate: OrgMessageTemplate = {
    organizationId: 1,
    channelType: 'EMAIL',
    templateType: 'REPORT_SHARE',
    subject: '',
    templateBody: '',
    description: 'Email Report Share Template'
  };

  // Available dynamic placeholders
  placeholders: { tag: string; label: string; sample: string }[] = [
    { tag: '{organizationName}', label: 'Lab/Org Name', sample: 'Spandan Diagnostic Center' },
    { tag: '{patientName}', label: 'Patient Name', sample: 'Priti Khadse' },
    { tag: '{testNames}', label: 'Test Names', sample: 'CBC, Blood Sugar Fasting' },
    { tag: '{accessionNo}', label: 'Accession No', sample: '540621616' },
    { tag: '{date}', label: 'Date', sample: moment().format('Do MMM, YYYY') },
    { tag: '{downloadUrl}', label: 'PDF Download Link', sample: 'https://app.spandancloud.com/backend/api/reports/downloadReport?id=123' },
    { tag: '{supportPhone}', label: 'Helpline / Contact', sample: '+91 9876543210' }
  ];

  constructor(
    private orgMessageTemplateService: OrgMessageTemplateService,
    private masterService: MasterServiceService,
    private snackBar: SnackbarMessageService,
    private cdr: ChangeDetectorRef
  ) {}

  ngOnInit(): void {
    this.initOrganization();
    this.loadAllOrganizations();
  }

  initOrganization(): void {
    const currentUser = JSON.parse(localStorage.getItem('currentUser') || '{}');
    if (currentUser?.organizationId) {
      this.selectedOrgId = Number(currentUser.organizationId);
    } else if (currentUser?.organizations?.[0]?.id) {
      this.selectedOrgId = Number(currentUser.organizations[0].id);
    }
    if (currentUser?.organizationName) {
      this.selectedOrgName = currentUser.organizationName;
    } else if (currentUser?.organizations?.[0]?.organizationName) {
      this.selectedOrgName = currentUser.organizations[0].organizationName;
    }
    this.loadTemplates();
  }

  loadAllOrganizations(): void {
    try {
      this.masterService.getAllOrganization({ dropdown: true, activeFlag: 'Y' }).subscribe({
        next: (res: any) => {
          if (Array.isArray(res)) {
            this.organizationList = res;
          } else if (res?.data && Array.isArray(res.data)) {
            this.organizationList = res.data;
          } else if (res?.content && Array.isArray(res.content)) {
            this.organizationList = res.content;
          }
          if (this.organizationList.length > 0) {
            const currentMatch = this.organizationList.find(o => Number(o.id) === Number(this.selectedOrgId));
            if (currentMatch) {
              this.selectedOrgName = currentMatch.organizationName || currentMatch.name || this.selectedOrgName;
            }
          }
          this.cdr.detectChanges();
        },
        error: () => {}
      });
    } catch (e) {}
  }

  onOrgChange(orgId: number): void {
    this.selectedOrgId = Number(orgId);
    const org = this.organizationList.find(o => Number(o.id) === this.selectedOrgId);
    if (org) {
      this.selectedOrgName = org.organizationName || org.name || 'Diagnostic Center';
    }
    this.loadTemplates();
  }

  loadTemplates(): void {
    this.isLoading = true;

    // Load WhatsApp Template
    this.orgMessageTemplateService.getTemplate(this.selectedOrgId, 'WHATSAPP', 'REPORT_SHARE').subscribe({
      next: (res) => {
        if (res && res.templateBody) {
          this.whatsappTemplate = { ...res, organizationId: this.selectedOrgId };
        } else {
          this.whatsappTemplate = this.orgMessageTemplateService.getDefaultTemplate(this.selectedOrgId, 'WHATSAPP', 'REPORT_SHARE');
        }
        this.cdr.detectChanges();
      },
      error: () => {
        this.whatsappTemplate = this.orgMessageTemplateService.getDefaultTemplate(this.selectedOrgId, 'WHATSAPP', 'REPORT_SHARE');
        this.cdr.detectChanges();
      }
    });

    // Load Email Template
    this.orgMessageTemplateService.getTemplate(this.selectedOrgId, 'EMAIL', 'REPORT_SHARE').subscribe({
      next: (res) => {
        if (res && res.templateBody) {
          this.emailTemplate = { ...res, organizationId: this.selectedOrgId };
        } else {
          this.emailTemplate = this.orgMessageTemplateService.getDefaultTemplate(this.selectedOrgId, 'EMAIL', 'REPORT_SHARE');
        }
        this.isLoading = false;
        this.cdr.detectChanges();
      },
      error: () => {
        this.emailTemplate = this.orgMessageTemplateService.getDefaultTemplate(this.selectedOrgId, 'EMAIL', 'REPORT_SHARE');
        this.isLoading = false;
        this.cdr.detectChanges();
      }
    });
  }

  insertTag(tag: string, target: 'whatsapp' | 'email-subject' | 'email-body'): void {
    if (target === 'whatsapp') {
      this.whatsappTemplate.templateBody = (this.whatsappTemplate.templateBody || '') + ' ' + tag;
    } else if (target === 'email-subject') {
      this.emailTemplate.subject = (this.emailTemplate.subject || '') + ' ' + tag;
    } else if (target === 'email-body') {
      this.emailTemplate.templateBody = (this.emailTemplate.templateBody || '') + ' ' + tag;
    }
    this.cdr.detectChanges();
  }

  restoreDefault(channel: 'WHATSAPP' | 'EMAIL'): void {
    if (channel === 'WHATSAPP') {
      const def = this.orgMessageTemplateService.getDefaultTemplate(this.selectedOrgId, 'WHATSAPP', 'REPORT_SHARE');
      this.whatsappTemplate.templateBody = def.templateBody;
    } else {
      const def = this.orgMessageTemplateService.getDefaultTemplate(this.selectedOrgId, 'EMAIL', 'REPORT_SHARE');
      this.emailTemplate.subject = def.subject;
      this.emailTemplate.templateBody = def.templateBody;
    }
    this.snackBar.showSuccess('Template reset to default format. Click Save to apply.');
  }

  saveCurrentTemplate(): void {
    this.isSaving = true;
    const templateToSave = this.activeTab === 'WHATSAPP' ? this.whatsappTemplate : this.emailTemplate;
    templateToSave.organizationId = this.selectedOrgId;

    this.orgMessageTemplateService.saveTemplate(templateToSave).subscribe({
      next: (res: any) => {
        this.isSaving = false;
        if (res?.data?.id) {
          templateToSave.id = res.data.id;
        }
        this.snackBar.showSuccess(`${this.activeTab === 'WHATSAPP' ? 'WhatsApp' : 'Email'} template saved successfully for ${this.selectedOrgName}!`);
        this.cdr.detectChanges();
      },
      error: (err: any) => {
        this.isSaving = false;
        console.error('Error saving template:', err);
        this.snackBar.showError('Could not save template. Please try again.');
        this.cdr.detectChanges();
      }
    });
  }

  getSamplePlaceholderData(): Record<string, string> {
    return {
      organizationName: this.selectedOrgName || 'Spandan Diagnostic Center',
      patientName: 'Priti Khadse',
      testNames: 'CBC, Lipid Profile',
      accessionNo: '540621616',
      date: moment().format('Do MMM, YYYY'),
      downloadUrl: 'https://app.spandancloud.com/backend/api/reports/downloadReport?id=123',
      supportPhone: '+91 9876543210'
    };
  }

  getWhatsAppRenderedPreview(): string {
    const data = this.getSamplePlaceholderData();
    return this.orgMessageTemplateService.renderTemplate(this.whatsappTemplate.templateBody || '', data);
  }

  getEmailRenderedSubject(): string {
    const data = this.getSamplePlaceholderData();
    return this.orgMessageTemplateService.renderTemplate(this.emailTemplate.subject || '', data);
  }

  getEmailRenderedBody(): string {
    const data = this.getSamplePlaceholderData();
    return this.orgMessageTemplateService.renderTemplate(this.emailTemplate.templateBody || '', data);
  }
}
