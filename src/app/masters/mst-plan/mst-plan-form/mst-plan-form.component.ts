import { Component, OnInit } from '@angular/core';
import { AbstractControl, FormBuilder, FormGroup, Validators } from '@angular/forms';
import { CommonService } from 'app/_services/common.service';
import { ALERT_MESSAGES } from 'app/_services/commons/common-static';
import { SharedModule } from 'app/_shared/shared.module';
import { MasterServiceService } from 'app/masters/_service/master-service.service';
@Component({
  selector: 'app-mst-plan-form',
  imports: [SharedModule],
  templateUrl: './mst-plan-form.component.html',
  styleUrl: './mst-plan-form.component.scss'
})
export class MstPlanFormComponent {

  form!: FormGroup;
  state: any = {};
  localStorageData: any = null;
  uploadedFiles: { [key: string]: File | null } = {};

  constructor(private fb: FormBuilder, private commonService: CommonService, private masterService: MasterServiceService) { }

  ngOnInit(): void {
    this.state = history.state;
    this.localStorageData = this.commonService.getLocalStorageData();

    this.form = this.fb.group({
      id: [null],
      planName: ['', Validators.required],
      planDetails: ['', Validators.required],
      startDate: ['', Validators.required],
      endDate: ['', Validators.required],
      price: ['', Validators.required],
      discountedPrice: ['', Validators.required],
      description: ['', Validators.required],
      activeFlag: ['Y']
    }, { validators: this.endDateAfterStartDate });

    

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

  disableWheel(event: WheelEvent): void {
  event.preventDefault();
}


endDateAfterStartDate(group: AbstractControl) {
  const start = group.get('startDate')?.value;
  const end = group.get('endDate')?.value;

  if (!start || !end) return null;
  return end > start ? null : { endBeforeStart: true };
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

        this.masterService.savePlan(this.form.getRawValue()).subscribe((resp: any) => {
          if (resp.status === 'SUCCESS') {
            history.back();
          }else{
            this.errorMessage = resp.message;
          }
        });
      }
    });
  }

  goBack(action: any): void {
    this.commonService.goBack(action);
  }
}
