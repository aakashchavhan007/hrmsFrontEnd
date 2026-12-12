import { Component, OnInit } from '@angular/core';
import { AbstractControl, FormBuilder, FormGroup, Validators } from '@angular/forms';
import { CommonService } from 'app/_services/common.service';
import { ALERT_MESSAGES } from 'app/_services/commons/common-static';
import { SharedModule } from 'app/_shared/shared.module';
import { MasterServiceService } from 'app/masters/_service/master-service.service';

@Component({
  selector: 'app-branch-plan-mapping-form',
  imports: [SharedModule],
  templateUrl: './branch-plan-mapping-form.component.html',
  styleUrl: './branch-plan-mapping-form.component.scss'
})
export class BranchPlanMappingFormComponent {

  form!: FormGroup;
  state: any = {};
  localStorageData: any = null;
  uploadedFiles: { [key: string]: File | null } = {};

minStartDateDate = new Date().toISOString().slice(0, 10); // yyyy-MM-dd


  constructor(private fb: FormBuilder, private commonService: CommonService, private masterService: MasterServiceService) { }

  ngOnInit(): void {
    this.state = history.state;
    this.localStorageData = this.commonService.getLocalStorageData();
this.getOrganizationList();
this.getBranchList();
this.getPlanList();

    this.form = this.fb.group({
      id: [null],
      organizationId: [null],
      branchId: ['', Validators.required],
      planId: ['', Validators.required],
      startDate: ['', Validators.required],
      endDate: ['', Validators.required],
      activeFlag: ['Y']
    },{ validators: this.endDateAfterStartDate });

    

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
endDateAfterStartDate(group: AbstractControl) {
  const start = group.get('startDate')?.value;
  const end = group.get('endDate')?.value;

  if (!start || !end) return null;
  return end >= start ? null : { endBeforeStart: true };
}


  patchData(data: any) {
    this.form.patchValue(data);
  }

  errorMessage:any;
saveState() {
  this.commonService.passParameter(ALERT_MESSAGES.SAVE_CONFIRM).then((confirmed) => {
    if (confirmed) {
      this.errorMessage = '';

      const raw = this.form.getRawValue();

      const payload = {
        ...raw,
        // startDateTime: this.toIsoLocalDateTime(raw.startDateTime),
        // endDateTime: this.toIsoLocalDateTime(raw.endDateTime)
      };

      this.masterService.saveBranchPlanMapping(payload).subscribe({
        next: (resp: any) => {
          if (resp.status === 'SUCCESS') {
            history.back();
          } else {
            this.errorMessage = resp.message;
          }
        },
        error: (err) => {
          this.errorMessage = 'Something went wrong';
          console.error(err);
        }
      });
    }
  });
}



  toIsoLocalDateTime(value: string): string | null {
  if (!value) return null;

  // Converts "2026-01-13T14:30" → "2026-01-13T14:30:00"
  return value.length === 16 ? `${value}:00` : value;
}

  
  
  filteredOrganizationList: any[] = [];
  organizationList: any[] = [];
  orgSearch: string = '';
  getOrganizationList() {
    this.masterService.getAllOrganization({ dropdown: true, activeFlag: 'Y' }).subscribe({
      next: (res) => {
        if (res['content']) {
          this.organizationList = res['content'] || [];
          this.filteredOrganizationList = [...this.organizationList];
        }
      },
      error: (err) => {
        console.error('Error fetching organization list:', err);
      }
    });
  }

  filterOrganizationList() {
    const search = this.orgSearch.toLowerCase();
    this.filteredOrganizationList = this.organizationList.filter(user =>
      (`${user.organizationName}`)
        .toLowerCase()
        .includes(search)
    );
  }
  
  
  filteredPlanList: any[] = [];
  planList: any[] = [];
  planSearch: string = '';
  getPlanList() {
    this.masterService.getAllPlan({ dropdown: true, activeFlag: 'Y' }).subscribe({
      next: (res) => {
        if (res['content']) {
          this.planList = res['content'] || [];
          this.filteredPlanList = [...this.planList];
        }
      },
      error: (err) => {
        console.error('Error fetching plan list:', err);
      }
    });
  }

  filterPlanList() {
    const search = this.planSearch.toLowerCase();
    this.filteredPlanList = this.planList.filter(user =>
      (`${user.planName}`)
        .toLowerCase()
        .includes(search)
    );
  }

  filteredBranchList: any[] = [];
  BranchList: any[] = [];
  branchSearch: string = '';
  getBranchList() {
    const organizationId = this.form?.get('organizationId')?.value;
    if (!organizationId) {
      this.BranchList = [];
      this.masterService.getAllBranch({ dropdown: true, activeFlag: 'Y' }).subscribe({
        next: (res) => {
          if (res['content']) {
            this.BranchList = res['content'] || [];
            this.filteredBranchList = [...this.BranchList];
          }
        },
        error: (err) => {
          console.error('Error fetching organization list:', err);
        }
      });
    } else {
      this.masterService.getBranchByOrganizationId({ dropdown: true, activeFlag: 'Y', organizationId: organizationId }).subscribe({
        next: (res) => {
          if (res['content']) {
            this.BranchList = res['content'] || [];
            this.filteredBranchList = [...this.BranchList];
          }
        },
        error: (err) => {
          console.error('Error fetching organization list:', err);
        }
      });
    }
  }

  filterBranchList() {
    const search = this.branchSearch.toLowerCase();
    this.filteredBranchList = this.BranchList.filter(user =>
      (`${user.branchName}`)
        .toLowerCase()
        .includes(search)
    );
  }

  goBack(action: any): void {
    this.commonService.goBack(action);
  }
}
