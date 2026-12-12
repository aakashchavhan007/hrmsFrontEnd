import { Component, OnInit } from '@angular/core';
import { FormBuilder, FormGroup, Validators } from '@angular/forms';
import { Router } from '@angular/router';
import { CommonService } from 'app/_services/common.service';
import { ALERT_MESSAGES } from 'app/_services/commons/common-static';
import { SharedModule } from 'app/_shared/shared.module';
import { MasterServiceService } from 'app/masters/_service/master-service.service';

@Component({
  selector: 'app-category-master-form',
  imports: [SharedModule],
  templateUrl: './category-master-form.component.html',
  styleUrl: './category-master-form.component.scss'
})
export class CategoryMasterFormComponent implements OnInit {

  form!: FormGroup;
  state: any = {};
  localStorageData: any = null;
  errorMessage: any;

  constructor(
    private fb: FormBuilder,
    private commonService: CommonService,
    private masterService: MasterServiceService,
    private router: Router
  ) { }

  ngOnInit(): void {
    this.state = history.state;
    this.localStorageData = this.commonService.getLocalStorageData();

    this.form = this.fb.group({
      id: [null],
      categoryName: ['', Validators.required],
      organizationId: [this.localStorageData?.organizationId || 1],
      activeFlag: ['Y']
    });

    if (this.state.action === 'edit' && this.state.row) {
      this.form.patchValue(this.state.row);
    }
  }

  saveState() {
    this.commonService.passParameter(ALERT_MESSAGES.SAVE_CONFIRM).then((confirmed) => {
      if (confirmed) {
        this.errorMessage = '';
        this.masterService.saveCategoryMaster(this.form.getRawValue()).subscribe((resp: any) => {
          if (resp.status == 'success' || resp.status == 'SUCCESS') {
            this.router.navigate(['/masters/category-master']);
          } else {
            this.errorMessage = resp.message || 'Failed to save category';
          }
        }, (error) => {
          this.errorMessage = error.error?.message || 'An error occurred';
        });
      }
    });
  }

  goBack(action: any): void {
    this.commonService.goBack(action);
  }
}
