import { Component, OnInit } from '@angular/core';
import { AbstractControl, FormBuilder, FormGroup, Validators } from '@angular/forms';
import { CommonService } from 'app/_services/common.service';
import { ALERT_MESSAGES } from 'app/_services/commons/common-static';
import { SharedModule } from 'app/_shared/shared.module';
import { MasterServiceService } from 'app/masters/_service/master-service.service';

@Component({
  selector: 'app-plan-service-mapping-form',
  imports: [SharedModule],
  templateUrl: './plan-service-mapping-form.component.html',
  styleUrl: './plan-service-mapping-form.component.scss'
})
export class PlanServiceMappingFormComponent {

  form!: FormGroup;
  state: any = {};
  localStorageData: any = null;
  uploadedFiles: { [key: string]: File | null } = {};

minStartDateString = new Date().toISOString().slice(0, 16);

  constructor(private fb: FormBuilder, private commonService: CommonService, private masterService: MasterServiceService) { }

  ngOnInit(): void {
    this.state = history.state;
    this.localStorageData = this.commonService.getLocalStorageData();
// this.getOrganizationList();
// this.getBranchList();
this.getServiceList();
this.getPlanList();


    this.form = this.fb.group({
      id: [null],
      // organizationId: [null],
      serviceId: ['', Validators.required],
      planId: ['', Validators.required],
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
endAfterStartValidator(group: AbstractControl) {
  const start = group.get('startDateTime')?.value;
  const end = group.get('endDateTime')?.value;

  if (!start || !end) return null;
  return end > start ? null : { endBeforeStart: true };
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
        ...raw
      };

      this.masterService.savePlanServiceMapping(payload).subscribe({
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
  
  
  filteredServiceList: any[] = [];
  serviceList: any[] = [];
  serviceSearch: string = '';
  getServiceList() {
    this.masterService.getAllService({ dropdown: true, activeFlag: 'Y' }).subscribe({
      next: (res) => {
        if (res['content']) {
          this.serviceList = res['content'] || [];
          this.filteredServiceList = [...this.serviceList];
        }
      },
      error: (err) => {
        console.error('Error fetching service  list:', err);
      }
    });
  }

  filterServiceList() {
    const search = this.serviceSearch.toLowerCase();
    this.filteredServiceList = this.serviceList.filter(user =>
      (`${user.serviceName}`)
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
