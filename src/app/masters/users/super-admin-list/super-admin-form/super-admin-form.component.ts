import { Component, OnInit } from '@angular/core';
import { FormBuilder, FormGroup, Validators } from '@angular/forms';
import { CommonService } from 'app/_services/common.service';
import { ALERT_MESSAGES } from 'app/_services/commons/common-static';
import { SharedModule } from 'app/_shared/shared.module';
import { MasterServiceService } from 'app/masters/_service/master-service.service';
import { DocumentTableComponent } from "app/_shared/components/document-table/document-table.component";

@Component({
  selector: 'app-super-admin-form',
  imports: [SharedModule, DocumentTableComponent],
  templateUrl: './super-admin-form.component.html',
  styleUrl: './super-admin-form.component.scss'
})
export class SuperAdminFormComponent {

  form!: FormGroup;
  state: any = {};
  localStorageData: any = null;
uploadedFiles: { [key: string]: File | null } = {};
uploadedDocuments: any[] = [];
documentTypeOptions:any = [];
  constructor(
    private fb: FormBuilder,
    private commonService: CommonService,
    private masterService: MasterServiceService
  ) { }

  ngOnInit(): void {
    this.state = history.state;
    this.localStorageData = this.commonService.getLocalStorageData();

    this.form = this.fb.group(
      {
        id: [null],
        userId: [null],
        firstName: [
          '',
          [Validators.required, Validators.pattern(/^[A-Za-z\s]+$/)], // Only letters and spaces
        ],
        middleName: [''],
        lastName: [
          '',
          [Validators.required, Validators.pattern(/^[A-Za-z\s]+$/)], // Only letters and spaces
        ],
        username: ['', Validators.required],
        email: ['', [Validators.required, Validators.email]],
        mobileNo: [
          '',
          [Validators.required, Validators.pattern(/^[0-9]{10}$/)],
        ],
        address: ['', Validators.required],
        aadharNo: [
          '',
          [ Validators.pattern(/^[0-9]{12}$/), Validators.maxLength(12)],
        ],
        password: ['', Validators.required],
        confirmPassword: ['', Validators.required],
        numberOfBranch: [null, [Validators.min(1)]],
        activeFlag: ['Y', Validators.required],
      },
      { validators: this.passwordMatchValidator }
    );


    if (this.state.action === 'edit') {
      this.form.patchValue(this.state.row);
    }
this.getBySupperAdmin();
 this.masterService.getByUserType('SUPPER-ADMIN').subscribe((resp: any) => {
        this.documentTypeOptions = resp || [];
    });
  }

  passwordMatchValidator(form: FormGroup) {
    const password = form.get('password')?.value;
    const confirmPassword = form.get('confirmPassword')?.value;
    return password === confirmPassword ? null : { passwordMismatch: true };
  }
  saveUser() {
    this.commonService.passParameter(ALERT_MESSAGES.SAVE_CONFIRM).then((confirmed) => {
      if (confirmed) {
        this.masterService.saveSuperAdmin({...this.form.getRawValue(), uploadedDocumentList: this.uploadedDocuments}).subscribe((resp: any) => {
          if (resp.status === 'SUCCESS') {
            history.back();
          }
        });
      }
    });
  }
  onlyNumberInput(event: KeyboardEvent) {
    const charCode = event.which ? event.which : event.keyCode;
    if (charCode < 48 || charCode > 57) {
      event.preventDefault();
    }
  }

  getBySupperAdmin() {
    this.masterService.getSuperAdminById(this.state?.row?.id).subscribe((data: any) => {
      console.log(data);
this.uploadedDocuments = data.uploadedDocumentList || [];
    });
  }


  goBack(action: any): void {
    this.commonService.goBack(action);
  }
}
