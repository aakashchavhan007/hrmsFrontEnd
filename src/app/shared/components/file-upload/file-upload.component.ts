/* eslint-disable @typescript-eslint/no-unused-vars */
/* eslint-disable @typescript-eslint/ban-types */
import { Component, ElementRef, HostListener } from '@angular/core';
import { ControlValueAccessor, NG_VALUE_ACCESSOR } from '@angular/forms';
import { MatButtonModule } from '@angular/material/button';
import { CommonService } from 'app/_services/common.service';
import { SharedModule } from 'app/_shared/shared.module';

@Component({
  selector: 'app-file-upload',
  templateUrl: './file-upload.component.html',
  providers: [
    {
      provide: NG_VALUE_ACCESSOR,
      useExisting: FileUploadComponent,
      multi: true,
    },
  ],
  styleUrls: ['./file-upload.component.scss'],
  imports: [MatButtonModule, SharedModule],
})
export class FileUploadComponent implements ControlValueAccessor {
  onChange!: Function;
  onTouched!: Function;

  public file: File | null = null;
  public uploadProgress: number = 0;
  public uploadedFilePath: string | null = null;

  constructor(
    private host: ElementRef<HTMLInputElement>,
    private fileUploadService: CommonService
  ) { }

  @HostListener('change', ['$event.target.files'])
  emitFiles(event: FileList) {
    const file = event && event.item(0);
    if (file) {
      this.file = file;
      this.uploadFile(file);
    }
  }

  writeValue(value: null) {
    this.host.nativeElement.value = '';
    this.file = null;
    this.uploadedFilePath = null;
  }

  registerOnChange(fn: Function) {
    this.onChange = fn;
  }

  registerOnTouched(fn: Function) {
    this.onTouched = fn;
  }

  private uploadFile(file: File) {
    const uploadImageData = new FormData();
    uploadImageData.append('file', file);
    uploadImageData.append('appName', 'WT');
    uploadImageData.append('serviceName', 'branch');

    this.fileUploadService.uploadAllTypeOfFileWT(uploadImageData).subscribe({
      next: (res: any) => {
        
        this.uploadedFilePath = res.filePath; // assuming backend returns { filePath: "..." }
        this.onChange(this.uploadedFilePath); // ✅ pass uploaded path to form
      },
      error: (err) => {
        console.error('Upload failed:', err);
        this.uploadedFilePath = null;
        this.onChange(this.uploadedFilePath); // ✅ pass uploaded path to form


        // alert('Image upload failed. Please try again.');
      },
      complete: () => {
        
      },
    });
  }

  previewFile(path: any) {
    this.fileUploadService.getDocPreview(path).subscribe((data: any) => {
      if (data['uri']) {
        const base64Data = data['uri'];

        // Detect content type (adjust if API gives it separately)
        const contentType = this.getContentType(base64Data) || 'application/pdf';

        // Decode base64 → binary
        const byteCharacters = atob(base64Data);
        const byteNumbers = new Array(byteCharacters.length);
        for (let i = 0; i < byteCharacters.length; i++) {
          byteNumbers[i] = byteCharacters.charCodeAt(i);
        }
        const byteArray = new Uint8Array(byteNumbers);

        // Create blob
        const blob = new Blob([byteArray], { type: contentType });

        // Create URL & open in new tab
        const url = URL.createObjectURL(blob);
        window.open(url, '_blank');
      }
    });
  }

  // Optional: Infer content type based on base64 header (if available)
  private getContentType(base64: string): string | null {
    if (base64.startsWith('JVBERi0')) return 'application/pdf'; // PDF
    if (base64.startsWith('/9j/')) return 'image/jpeg';          // JPG
    if (base64.startsWith('iVBORw0')) return 'image/png';        // PNG
    return null;
  }

  

}
