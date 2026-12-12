import { Component, OnInit } from '@angular/core';
import { FormBuilder, FormGroup, Validators } from '@angular/forms';
import { CommonService } from 'app/_services/common.service';
import { ALERT_MESSAGES } from 'app/_services/commons/common-static';
import { SharedModule } from 'app/_shared/shared.module';
import { MasterServiceService } from 'app/masters/_service/master-service.service';
import { active } from 'd3';

@Component({
  selector: 'app-payment-mode-details-form',
  imports: [SharedModule],
  templateUrl: './payment-mode-details-form.component.html',
  styleUrl: './payment-mode-details-form.component.scss'
})
export class PaymentModeDetailsFormComponent {

  form!: FormGroup;
  state: any = {};
  localStorageData: any = null;
  uploadedFiles: { [key: string]: File | null } = {};
minToDate: Date | null = null;
  constructor(private fb: FormBuilder, private commonService: CommonService, private masterService: MasterServiceService) { }

  ngOnInit(): void {
    this.state = history.state;
    this.localStorageData = this.commonService.getLocalStorageData();

    this.form = this.fb.group({
      id: [null],
      organizationId: [this.localStorageData.organizationId, Validators.required],
      bankName: ['', Validators.required],
      ifsc: ['', Validators.required],
      branchName: ['', Validators.required],
      upiName: ['', Validators.required],
      upiId: ['', Validators.required],
      mobileNumber: ['',],
      paymentModeId: [null, Validators.required],
      activeFlag: ['Y']
    });

    

    if (this.state.action === 'edit') {
      this.form.patchValue(this.state.row);
    }
this.getAllPaymentModeList();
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

  errorMessage:any;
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

        this.masterService.savePaymentModeDetailsConfig({...this.form.getRawValue(),fromDate:this.commonService.getMyDateFormate(this.form.get('fromDate')?.value),toDate:this.commonService.getMyDateFormate(this.form.get('toDate')?.value)}).subscribe((resp: any) => {
          if (resp.status === 'success') {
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

  
  filteredPaymentModeList: any[] = [];
paymentModeList: any[] = [];
paymentModeSearch: string = '';

getAllPaymentModeList() {
  this.paymentModeList = [];
  this.filteredPaymentModeList = [];

  this.masterService.getAllPaymentMode({organizationId:this.localStorageData.organizationId,searchParam:''}).subscribe({
    next: (res: any) => {
      if (res) {
        this.paymentModeList = res.content || [];
        this.filteredPaymentModeList = [...this.paymentModeList];
      }
    },
    error: (err: any) => {
      console.error('Error fetching doctor list:', err);
    }
  });
}

filterDoctorList() {
  const search = this.paymentModeSearch.toLowerCase();

  this.filteredPaymentModeList = this.paymentModeList.filter(doctor =>
    (`${doctor.paymentMode}`)
      .toLowerCase()
      .includes(search)
  );
}


  doctorSelectEvent(paymentModeId: any) {
   console.log("Selected Doctor ID:", paymentModeId);
   this.form.patchValue({ paymentModeId: paymentModeId });
    // this.selectedDoctorId = paymentModeId;
    // this.getTableData({ searchParam: null, dropdown: false, page: 0, size: 10, sortBy: 'id', sortDir: 'asc' });
  }
  goBack(action: any): void {
    this.commonService.goBack(action);
  }
}
