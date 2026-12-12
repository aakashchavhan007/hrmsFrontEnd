import { Component, OnInit } from '@angular/core';
import { FormBuilder, FormGroup, Validators } from '@angular/forms';
import { CommonService } from 'app/_services/common.service';
import { ALERT_MESSAGES } from 'app/_services/commons/common-static';
import { SharedModule } from 'app/_shared/shared.module';
import { MasterServiceService } from 'app/masters/_service/master-service.service';
import { active } from 'd3';

@Component({
  selector: 'app-mst-service-form',
  imports: [SharedModule],
  templateUrl: './mst-service-form.component.html',
  styleUrl: './mst-service-form.component.scss'
})
export class MstServiceFormComponent {

  form!: FormGroup;
  state: any = {};
  localStorageData: any = null;
  uploadedFiles: { [key: string]: File | null } = {};
serviceTypeList:any[] = [];
filterdeServiceTypeList:any[] = [];
  constructor(private fb: FormBuilder, private commonService: CommonService, private masterService: MasterServiceService) { }

  ngOnInit(): void {
    this.state = history.state;
    this.localStorageData = this.commonService.getLocalStorageData();
this.getAllServiceType();
    this.form = this.fb.group({
      id: [null],
      serviceTypeId: ['', Validators.required],
      serviceName: ['', Validators.required],
      remark: [''],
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


getAllServiceType() {
    const paramData = {
      pageIndex: 0,
      pageSize: 1000,
      searchTerm: '',
      sortColumn: 'serviceTypeName',
      sortDirection: 'asc'
    };

    this.masterService.getAllServiceType(paramData).subscribe(
      (response: any) => {
        this.serviceTypeList = response.content || [];
        this.filterdeServiceTypeList = response.content || [];
      },
      (error: any) => {
        console.error('Error fetching service types:', error);
      }
    );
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

        this.masterService.saveService(this.form.getRawValue()).subscribe((resp: any) => {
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
