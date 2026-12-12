import { Component, Inject } from '@angular/core';
import { MAT_DIALOG_DATA, MatDialogRef } from '@angular/material/dialog';
import { CommonService } from 'app/_services/common.service'; 
import { HttpEvent, HttpEventType } from '@angular/common/http';

@Component({
  selector: 'app-file-upload-dialog',
  templateUrl: './file-upload-dialog.component.html',
  styleUrls: ['./file-upload-dialog.component.scss']
})
export class FileUploadDialogComponent {
  selectedFile: File | null = null;
  uploadProgress = 0;

  constructor(
    private dialogRef: MatDialogRef<FileUploadDialogComponent>,
    private commonService: CommonService,
    @Inject(MAT_DIALOG_DATA) public data: { folderName: string }
  ) {}

  onFileSelected(event: Event) {
    const input = event.target as HTMLInputElement;
    if (input.files?.length) {
      this.selectedFile = input.files[0];
    }
  }

  onFileDropped(event: DragEvent) {
    event.preventDefault();
    if (event.dataTransfer?.files.length) {
      this.selectedFile = event.dataTransfer.files[0];
    }
  }

  onDragOver(event: DragEvent) {
    event.preventDefault();
  }

  onCancel() {
    this.selectedFile = null;
    this.dialogRef.close();
  }

  onUpload() {
    if (!this.selectedFile) {
      alert('Please select a file first.');
      return;
    }

    const formData = new FormData();
    formData.append('file', this.selectedFile);
    formData.append('appName', 'WT');
    formData.append('serviceName', this.data.folderName || 'General');

   this.commonService.uploadFile(formData).subscribe({
  next: (event: HttpEvent<any>) => {
    if (event.type === HttpEventType.UploadProgress && event.total) {
      this.uploadProgress = Math.round((100 * event.loaded) / event.total);
      
    } else if (event.type === HttpEventType.Response) {
      const uploadedFile = event.body;
      

      // Pass the full response to the afterClosed subscriber
      this.dialogRef.close(uploadedFile);
    }
  },
  error: (err:any) => {
    console.error('Upload failed:', err);
    alert('File upload failed. Please try again.');
  }
});

  }

  downloadSampleFile() {
    const sampleFileUrl = '/opt/rfsindia/document/Sample-Transactions.xlsx'; 
    this.commonService.downloadFileForSample(sampleFileUrl); 
  }
}
