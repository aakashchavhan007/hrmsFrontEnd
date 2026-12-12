import { Component, OnInit } from '@angular/core';
import { AbstractControl, FormBuilder, FormGroup, Validators } from '@angular/forms';
import { CommonService } from 'app/_services/common.service';
import { ALERT_MESSAGES } from 'app/_services/commons/common-static';
import { SharedModule } from 'app/_shared/shared.module';
import { MasterServiceService } from 'app/masters/_service/master-service.service';
import { active } from 'd3';

@Component({
  selector: 'app-mst-coupon-form',
  imports: [SharedModule],
  templateUrl: './mst-coupon-form.component.html',
  styleUrl: './mst-coupon-form.component.scss'
})
export class MstCouponFormComponent {

  form!: FormGroup;
  state: any = {};
  localStorageData: any = null;
  uploadedFiles: { [key: string]: File | null } = {};
minStartDateDate = new Date().toISOString().slice(0, 10); // yyyy-MM-dd

  constructor(private fb: FormBuilder, private commonService: CommonService, private masterService: MasterServiceService) { }

  ngOnInit(): void {
    this.state = history.state;
    this.localStorageData = this.commonService.getLocalStorageData();

    this.form = this.fb.group({
      id: [null],
      couponCode: ['', Validators.required],
      openDate: ['', Validators.required],
      closeDate: ['', Validators.required],
      couponAmount: ['', Validators.required],
      remark: ['',],
      activeFlag: ['Y']
    });

    

    if (this.state.action === 'edit') {
      this.form.patchValue(this.state.row);
    }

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

        this.masterService.saveCoupon(this.form.getRawValue()).subscribe((resp: any) => {
          if (resp.status === 'SUCCESS') {
            history.back();
          }else{
            this.errorMessage = resp.message;
          }
        });
      }
    });
  }

  endDateAfterStartDate(group: AbstractControl) {
  const start = group.get('startDate')?.value;
  const end = group.get('endDate')?.value;

  if (!start || !end) return null;
  return end >= start ? null : { endBeforeStart: true };
}


  goBack(action: any): void {
    this.commonService.goBack(action);
  }
}

