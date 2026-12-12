import { Component, OnInit } from '@angular/core';
import { FormBuilder, FormGroup, Validators } from '@angular/forms';
import { CommonService } from 'app/_services/common.service';
import { ALERT_MESSAGES } from 'app/_services/commons/common-static';
import { SharedModule } from 'app/_shared/shared.module';
import { MasterServiceService } from 'app/masters/_service/master-service.service';
import { active } from 'd3';

@Component({
  selector: 'app-mst-document-type-form',
  imports: [SharedModule],
  templateUrl: './mst-document-type-form.component.html',
  styleUrl: './mst-document-type-form.component.scss'
})
export class MstDocumentTypeFormComponent {

  form!: FormGroup;
  state: any = {};
  localStorageData: any = null;
  uploadedFiles: { [key: string]: File | null } = {};
minToDate: Date | null = null;
userTypeList: any[] = ["ORGANIZATION","PATIENT","ADMIN","STAFF","INTERNAL-DOCTOR","EXTERNAL-DOCTOR","SUPPER-ADMIN","VENDOR"];
keyList: any[] = ["WATER_MARK", "HEADER", "AUTHORITY_SIGN", "FOOTER", "PAYMENT_RECEIPT_SIGN", "LOGO","ADHAR_CARD","PAN_CARD","OTHER","DRIVING_LICENSE","VOTER_ID"];
  constructor(private fb: FormBuilder, private commonService: CommonService, private masterService: MasterServiceService) { }

  ngOnInit(): void {
    this.state = history.state;
    // this.localStorageData = this.commonService.getLocalStorageData();

    this.form = this.fb.group({
      id: [null],
      // organizationId: [this.localStorageData.organizationId, Validators.required],
      key: ['', Validators.required],
      value: ['', Validators.required],
      userType: [null, Validators.required],
      activeFlag: ['Y']
    });

    

    if (this.state.action === 'edit') {
      this.form.patchValue(this.state.row);
    }

  }

  patchData(data: any) {
    this.form.patchValue(data);
  }

  errorMessage:any;
  saveState() {
    this.commonService.passParameter(ALERT_MESSAGES.SAVE_CONFIRM).then((confirmed) => {
      if (confirmed) {
        this.errorMessage = '';

        this.masterService.saveDocumentType(this.form.getRawValue()).subscribe((resp: any) => {
          if (resp.status === 'SUCCESS') {
            history.back();
          }else{
            this.errorMessage = resp.message;
          }
        });
      }
    });
  }


  onFromDateChange() {
  const fromDate = this.form.get('fromDate')?.value;
  const toDate = this.form.get('toDate')?.value;

  this.minToDate = fromDate;

  // If To Date is less than From Date → reset it
  if (fromDate && toDate && toDate < fromDate) {
    this.form.patchValue({ toDate: null });
  }
  }

  
keySelectionEvent(value: any) {
  const data = value
    .toLowerCase()
    .split('_')
    .map((word: string) => word.charAt(0).toUpperCase() + word.slice(1))
    .join(' ');

  this.form.patchValue({ value: data });
}



  goBack(action: any): void {
    this.commonService.goBack(action);
  }
}
