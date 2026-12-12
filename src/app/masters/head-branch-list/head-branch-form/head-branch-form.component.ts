import { Component, OnInit } from '@angular/core';
import { FormBuilder, FormGroup, Validators } from '@angular/forms';
import { MatDialog } from '@angular/material/dialog';
import { CommonService } from 'app/_services/common.service';
import { ALERT_MESSAGES } from 'app/_services/commons/common-static';
import { DocPreviewComponent } from 'app/_shared/components/doc-preview/doc-preview.component';
import { SharedModule } from 'app/_shared/shared.module';
import { FileUploadDialogComponent } from 'app/COMMON/dialog/file-upload-dialog/file-upload-dialog.component';
import { MasterServiceService } from 'app/masters/_service/master-service.service';
import { DocumentTableComponent } from "app/_shared/components/document-table/document-table.component";

@Component({
  selector: 'app-head-branch-form',
  imports: [SharedModule, DocumentTableComponent],
  templateUrl: './head-branch-form.component.html',
  styleUrl: './head-branch-form.component.scss'
})
export class HeadBranchFormComponent {
  form!: FormGroup;
  state: any = {};
  localStorageData: any = null;
  uploadedFiles: { [key: string]: File | null } = {};
  uploadedDocuments: any[] = [];
  documentTypeOptions: any = [];
  logoPreviewUrl: string | null = null;
  constructor(private fb: FormBuilder, private commonService: CommonService, private masterService: MasterServiceService, private dialog: MatDialog) { }

  ngOnInit(): void {
    this.state = history.state;
    this.localStorageData = this.commonService.getLocalStorageData();
    this.form = this.fb.group({
      id: [null],
      organizationName: ['', Validators.required],
      passKey: ['', Validators.required],
      activeFlag: ['Y', Validators.required],
      logoPath: [null],
      logoName: [null]
    });

    this.getByOrganizationId();



    if (this.state.action === 'edit') {
      this.form.patchValue(this.state.row);

    }

    this.masterService.getByUserType('ORGANIZATION').subscribe((resp: any) => {
      this.documentTypeOptions = resp || [];
    });
    // if (this.state.action === 'edit') {
    //   this.commonService.getByIdState(this.state.row.id).subscribe(
    //     (res) => this.patchData(res),
    //     (err) => console.error(err)
    //   );
    // }
  }

  patchData(data: any) {
    this.form.patchValue(data);
  }


  // addDocument() {
  //   this.uploadedDocuments.push(
  //     this.commonService.createEmptyDocument({userId: 0, patientId: 0})
  //   );
  // }
  // onDocumentSelected(doc: any) {
  //   this.commonService
  //     .uploadDocument(this.uploadedDocuments, doc)
  //     .subscribe(updatedDocs => {
  //       this.uploadedDocuments = updatedDocs;
  //     });
  // }
  // viewDocument(doc: any) {
  //   this.commonService.previewDocument(doc.filePath);
  // }
  // deleteDocument(index: number) {
  //   this.uploadedDocuments =
  //     this.commonService.deleteDocument(this.uploadedDocuments, index);
  // }



  getByOrganizationId() {
    this.masterService.getByOrganizationId(this.state.row.id).subscribe((resp: any) => {
      // if (resp.status === 'success') {      
      this.form.patchValue(resp);
      this.uploadedDocuments = resp.uploadedDocumentList || [];
      if (resp.logoPath) {
        this.fetchLogoPreview(resp.logoPath);
      }
      // }
    });
  }



  errorMessage: any;
  saveState() {

    this.commonService.passParameter(ALERT_MESSAGES.SAVE_CONFIRM).then((confirmed) => {
      if (confirmed) {
        this.errorMessage = '';
        // const formData = new FormData();
        // Object.keys(this.form.value).forEach((key) => {
        //   formData.append(key, this.form.value[key]);
        // });
        // Object.keys(this.uploadedFiles).forEach((key) => {
        //   if (this.uploadedFiles[key]) {
        //     formData.append(key, this.uploadedFiles[key] as File);
        //   }
        // });

        this.masterService.saveHeadBranch({ ...this.form.getRawValue(), uploadedDocumentList: this.uploadedDocuments }).subscribe((resp: any) => {
          if (resp.status === 'success') {
            history.back();
          } else {
            this.errorMessage = resp.message;
          }
        });
      }
    });
  }

  goBack(action: any): void {
    this.commonService.goBack(action);
  }

  onLogoSelected() {
    const currentLogo = { fileName: this.form.value.logoName, filePath: this.form.value.logoPath };
    this.commonService.uploadDocument([currentLogo], currentLogo, 'Organization_Logo').subscribe(res => {
      if (res && res.length > 0) {
        const uploadedLogo = res[0];
        this.form.patchValue({
          logoPath: uploadedLogo.filePath,
          logoName: uploadedLogo.fileName
        });
        this.fetchLogoPreview(uploadedLogo.filePath);
      }
    });
  }

  removeLogo() {
    this.form.patchValue({
      logoPath: null,
      logoName: null
    });
    this.logoPreviewUrl = null;
  }

  viewLogo() {
    if (this.form.value.logoPath) {
      this.commonService.previewDocument(this.form.value.logoPath);
    }
  }

  fetchLogoPreview(filePath: string) {
    if (!filePath) {
      this.logoPreviewUrl = null;
      return;
    }
    this.commonService.getDocPreview(filePath).subscribe((resp: any) => {
      const byteCharacters = atob(resp.uri);
      const byteNumbers = new Array(byteCharacters.length);
      for (let i = 0; i < byteCharacters.length; i++) {
        byteNumbers[i] = byteCharacters.charCodeAt(i);
      }
      const byteArray = new Uint8Array(byteNumbers);
      const blob = new Blob([byteArray], { type: resp.mimeType });
      this.logoPreviewUrl = URL.createObjectURL(blob);
    });
  }
}
