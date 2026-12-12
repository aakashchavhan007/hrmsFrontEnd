import { Component, Inject } from "@angular/core";
import { MatButtonModule } from "@angular/material/button";
import { MatCardModule } from "@angular/material/card";
import {
  MAT_DIALOG_DATA,
  MatDialog,
  MatDialogRef,
} from "@angular/material/dialog";
import { DomSanitizer, SafeResourceUrl } from "@angular/platform-browser";
import { SharedModule } from "app/_shared/shared.module";
@Component({
  selector: "app-doc-preview",
  templateUrl: "./doc-preview.component.html",
  styleUrls: ["./doc-preview.component.scss"],
  imports: [
    SharedModule
  ]
})
export class DocPreviewComponent {

  safeUrl: SafeResourceUrl;

  constructor(
    public dialogRef: MatDialogRef<DocPreviewComponent>,
    @Inject(MAT_DIALOG_DATA) public data: any,
    private sanitizer: DomSanitizer
  ) {
    this.safeUrl = this.sanitizeUrl(data.imgUrl);
  }

  private sanitizeUrl(url: string): SafeResourceUrl {
    return this.sanitizer.bypassSecurityTrustResourceUrl(url);
  }

  ngAfterViewInit() {
    const iframe = document.querySelector('iframe');

    if (iframe) {
      iframe.onload = () => {
        const contentWindow = iframe.contentWindow;
        const contentDocument = iframe.contentDocument || contentWindow?.document; // Null check added

        if (contentDocument) {
          // Check for images inside the iframe
          const img = contentDocument.querySelector('img');
          if (img) {
            this.resizeImage(img, iframe);
          }
        }
      };
    }
  }


  // ngAfterViewInit() {
  //   const iframe = document.querySelector('iframe');
  //   if (iframe) {
  //     iframe.onload = () => {
  //       const doc = iframe.contentDocument || iframe.contentWindow.document;


  //       const img = doc.querySelector('img');
  //       if (img) {
  //         this.resizeImage(img, iframe);
  //       }
  //     };
  //   }
  // }

  // Resizes the image within the iframe to fit within the module's size
  private resizeImage(img: HTMLImageElement, iframe: HTMLIFrameElement) {
    // Ensure the image is resized to fit within the iframe's width and height
    const iframeWidth = iframe.offsetWidth;
    const iframeHeight = iframe.offsetHeight;

    // Calculate the aspect ratio of the image
    const aspectRatio = img.naturalWidth / img.naturalHeight;

    // Resize the image based on the iframe size
    if (iframeWidth / iframeHeight > aspectRatio) {
      // Fit by width
      img.style.width = '100%';
      img.style.height = 'auto';  // Maintain aspect ratio
    } else {
      // Fit by height
      img.style.height = '100%';
      img.style.width = 'auto';  // Maintain aspect ratio
    }
  }
  // constructor(
  //   private dialog: MatDialog,
  //   public dialogRef: MatDialogRef<DocPreviewComponent>,
  //   @Inject(MAT_DIALOG_DATA) public data: any
  // ) {}
}
