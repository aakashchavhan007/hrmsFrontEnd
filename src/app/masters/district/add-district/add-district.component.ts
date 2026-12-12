import { Component, OnInit } from '@angular/core';
import { FormBuilder, FormGroup, Validators } from '@angular/forms';
import { CommonService } from 'app/_services/common.service';
import { ALERT_MESSAGES } from 'app/_services/commons/common-static';
import { SharedModule } from 'app/_shared/shared.module';
import { MasterServiceService } from 'app/masters/_service/master-service.service';

@Component({
  selector: 'app-add-district',
  imports: [SharedModule],
  templateUrl: './add-district.component.html',
  styleUrl: './add-district.component.scss'
})
export class AddDistrictComponent {

  form!: FormGroup;
  state: any = {};
  localStorageData: any = null;
  uploadedFiles: { [key: string]: File | null } = {};

  constructor(private fb: FormBuilder, private commonService: CommonService, private masterService: MasterServiceService) { }

  ngOnInit(): void {
    this.state = history.state;
    this.localStorageData = this.commonService.getLocalStorageData();
    this.fetchState();
    this.form = this.fb.group({
      id: [null],
      stateId: [null],
      stateSearch: [],
      districtName: [''],
      activeFlag: ['Y'],
    });

    if (this.state.action === 'edit') {
      this.form.patchValue(this.state.row);
    }
    // if (this.state.action === 'edit') {
    //   this.commonService.getByIdBranch(this.state.row.id).subscribe(
    //     (res) => this.patchData(res),
    //     (err) => console.error(err)
    //   );
    // }
  }

  patchData(data: any) {
    this.form.patchValue(data);
  }

  fetchState() {
    this.masterService.getAllActiveState().subscribe((data: any) => {
      
      if (data['content']) {
        this.stateList = data['content'];
        this.filteredStateList = data['content']
      }
    })
  }
  filteredStateList: any[] = [];
  stateList: any = [];
  filterStateList() {
    const search = this.form.get('stateSearch')?.value?.toLowerCase() || '';
    this.filteredStateList = this.stateList.filter((state: any) =>
      (`${state.state}`)
        .toLowerCase()
        .includes(search)
    );
  }

  saveDistrict() {
    this.commonService.passParameter(ALERT_MESSAGES.SAVE_CONFIRM).then((confirmed) => {
      if (confirmed) {
        // const formData = new FormData();
        // Object.keys(this.form.value).forEach((key) => {
        //   formData.append(key, this.form.value[key]);
        // });
        // Object.keys(this.uploadedFiles).forEach((key) => {
        //   if (this.uploadedFiles[key]) {
        //     formData.append(key, this.uploadedFiles[key] as File);
        //   }
        // });

        this.masterService.saveDistrict(this.form.getRawValue()).subscribe((resp: any) => {
          if (resp.status === 'SUCCESS') {
            history.back();
          }
        });
      }
    });
  }

  goBack(action: any): void {
    this.commonService.goBack(action);
  }
}
