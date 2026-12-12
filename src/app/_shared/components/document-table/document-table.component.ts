import { Component, Input, Output, EventEmitter } from '@angular/core';
import { CommonService } from 'app/_services/common.service';
import { SharedModule } from 'app/_shared/shared.module';

@Component({
  selector: 'app-document-table',
  imports: [SharedModule],
  templateUrl: './document-table.component.html'
})
export class DocumentTableComponent {

  @Input() uploadedDocuments: any[] = [];
  @Input() documentTypeOptions: any[] = [];
  @Input() isViewOnly: boolean = false;

  @Output() documentsChange = new EventEmitter<any[]>();

  constructor(private docService: CommonService) {}

  addDocument() {
    if (this.isViewOnly) return;
    this.uploadedDocuments.push(this.docService.createEmptyDocument({userId: 0, patientId: 0}));
    this.documentsChange.emit(this.uploadedDocuments);
  }

  onDocumentSelected(doc: any) {
    if (this.isViewOnly) return;
    this.docService
      .uploadDocument(this.uploadedDocuments, doc)
      .subscribe(updatedDocs => {
        this.uploadedDocuments = updatedDocs;
        this.documentsChange.emit(this.uploadedDocuments);
      });
  }

  viewDocument(doc: any) {
    if (doc.filePath) {
      this.docService.previewDocument(doc.filePath);
    } else if (doc.url || doc.fileUrl) {
      window.open(doc.url || doc.fileUrl, '_blank');
    }
  }

  deleteDocument(index: number) {
    if (this.isViewOnly) return;
    this.uploadedDocuments =
      this.docService.deleteDocument(this.uploadedDocuments, index);
    this.documentsChange.emit(this.uploadedDocuments);
  }

  getDocumentTypeLabel(key: any): string {
    if (!key) return '-';
    const opt = this.documentTypeOptions?.find(o => o.key === key || o.value === key);
    return opt ? opt.value : key;
  }

  getFileBaseName(fileName: string): string {
    if (!fileName) return '';
    const lastDotIndex = fileName.lastIndexOf('.');
    if (lastDotIndex === -1) return fileName;
    return fileName.substring(0, lastDotIndex);
  }

  getFileExtension(fileName: string): string {
    if (!fileName) return '';
    const lastDotIndex = fileName.lastIndexOf('.');
    if (lastDotIndex === -1) return '';
    return fileName.substring(lastDotIndex);
  }

  onFileNameChange(doc: any, event: Event) {
    if (this.isViewOnly) return;
    const inputElement = event.target as HTMLInputElement;
    const newBaseName = inputElement.value;
    const ext = this.getFileExtension(doc.fileName);
    doc.fileName = newBaseName + ext;
    this.documentsChange.emit(this.uploadedDocuments);
  }
}
