import { Component, OnInit } from '@angular/core';
import { FormBuilder, FormGroup, Validators } from '@angular/forms';
import { CommonService } from 'app/_services/common.service';
import { ALERT_MESSAGES } from 'app/_services/commons/common-static';
import { SharedModule } from 'app/_shared/shared.module';
import { MasterServiceService } from 'app/masters/_service/master-service.service';
import { active } from 'd3';

@Component({
  selector: 'app-mst-reminder-form',
  imports: [SharedModule],
  templateUrl: './mst-reminder-form.component.html',
  styleUrl: './mst-reminder-form.component.scss'
})
export class MstReminderFormComponent {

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
      type: ['', Validators.required],
      value: ['', Validators.required],
      name: ['', Validators.required],
      note: ['',],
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

        this.masterService.saveReminder(this.form.getRawValue()).subscribe((resp: any) => {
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
