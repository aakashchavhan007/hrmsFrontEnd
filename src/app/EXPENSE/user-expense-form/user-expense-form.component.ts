import { Component, OnInit } from '@angular/core';
import { FormBuilder, FormGroup, Validators } from '@angular/forms';
import { FileUploadComponent } from '@shared/components/file-upload/file-upload.component';
import { CommonService } from 'app/_services/common.service';
import { ALERT_MESSAGES } from 'app/_services/commons/common-static';
import { SharedModule } from 'app/_shared/shared.module';
import { MasterServiceService } from 'app/masters/_service/master-service.service';
import moment from 'moment';

@Component({
  selector: 'app-user-expense-form',
  imports: [SharedModule],
  templateUrl: './user-expense-form.component.html',
  styleUrl: './user-expense-form.component.scss'
})
export class UserExpenseFormComponent {

  role: string = '';
  BranchList: any[] = [];
  filteredBranchList: any[] = [];
  branchSearch: string = '';
  employeeList: any[] = [];
  filteredEmployeeList: any[] = [];
  employeeSearch: string = '';

  form!: FormGroup;
  state: any = {};
  localStorageData: any = null;
  uploadedFiles: { [key: string]: File | null } = {};

  constructor(private fb: FormBuilder, private commonService: CommonService, private masterService: MasterServiceService) { }
  currentUser: any = null;
  ngOnInit(): void {
    this.state = history.state;
    // this.fetchDistrict(null);
    // this.fetchTaluka(null);
    // this.fetchState();

    this.localStorageData = this.commonService.getLocalStorageData();
    this.role = this.localStorageData?.roles?.[0] || '';

    this.form = this.fb.group({
      id: [null],
      userId: [null, Validators.required],
      branchId: [null, Validators.required],
      organizationId: [null],
      sanctionDate: [''],
      sanctionRemark: [''],
      sanctionAmount: [''],
      staffRemark: [''],
      amount: ['', Validators.required],
      status: [''],
      activeFlag: ['Y'],
    });

    if (this.state.action === 'edit') {
      if (this.state.row?.id) {
        this.masterService.getTrnExpenseById(this.state.row.id).subscribe({
          next: (res) => {
            this.patchData(res);
            if (res) {
              this.filteredEmployeeList = [{ userId: res.userId, fullName: (res.firstName || '') + ' ' + (res.lastName || '') }];
              this.filteredBranchList = [{ id: res.branchId, branchName: res.branchName }];
              this.filteredOrganizationList = [{ id: res.organizationId, organizationName: res.organizationName }];
            }
          },
          error: (err) => console.error(err)
        });
      }
    } else {
      this.getOrganizationList();
      if (this.role === 'ADMIN') {
        this.getBranchList();
      }
      if (this.localStorageData) {
        this.form.patchValue({
          userId: this.role === 'STAFF' ? this.localStorageData.id : null,
          branchId: this.role !== 'ADMIN' ? this.localStorageData.branchId : null,
          organizationId: this.localStorageData.organizationId
        });

        if (this.role !== 'ADMIN' && this.role !== 'STAFF') {
          this.getEmployeeList(this.localStorageData.branchId);
        }
      }
    }
  }

  patchData(data: any) {
    this.form.patchValue(data);
    if (!this.form.get('sanctionAmount')?.value && this.form.get('amount')?.value) {
      this.form.patchValue({ sanctionAmount: this.form.get('amount')?.value });
    }
    if (data.branchId && this.role !== 'STAFF' && this.state.action !== 'edit') {
      this.getEmployeeList(data.branchId);
    }
    if (data.status === 'RECOVERED') {
      this.form.disable();
    }
  }

  saveWithStatus(status: string) {
    this.form.get('status')?.setValue(status);
    this.saveBranch();
  }



  fetchTaluka(districtId: any) {
    this.talukaList = [];
    this.filteredTalukatList = [];
    // const stateId = this.form.get('stateId')?.value?.toLowerCase() || '';
    if (districtId) {
      this.masterService.getAllTalukaByDistrictId(districtId).subscribe((data: any) => {
        if (data) {
          this.talukaList = data;
          this.filteredTalukatList = data
        }
      })
    } else {

      this.masterService.getAllActiveTaluka().subscribe((data: any) => {
        if (data['content']) {
          this.talukaList = data['content'];
          this.filteredTalukatList = data['content']
        }
      })
    }
  }
  filteredTalukatList: any[] = [];
  talukaList: any = [];
  filterTalukaList() {
    const search = this.form.get('talukaSearch')?.value?.toLowerCase() || '';
    this.filteredTalukatList = this.talukaList.filter((dist: any) =>
      (`${dist.talukaName}`)
        .toLowerCase()
        .includes(search)
    );
  }



  fetchDistrict(stateId: any) {
    this.districtList = [];
    this.filteredDistrictList = [];
    // const stateId = this.form.get('stateId')?.value?.toLowerCase() || '';
    if (stateId) {
      this.masterService.getAllDistrictByStateId(stateId).subscribe((data: any) => {
        if (data) {
          this.districtList = data;
          this.filteredDistrictList = data
        }
      })
    } else {

      this.masterService.getAllActiveDistrict().subscribe((data: any) => {
        if (data['content']) {
          this.districtList = data['content'];
          this.filteredDistrictList = data['content']
        }
      })
    }
  }
  filteredDistrictList: any[] = [];
  districtList: any = [];
  filterDistrictList() {
    const search = this.form.get('districtSearch')?.value?.toLowerCase() || '';
    this.filteredDistrictList = this.districtList.filter((dist: any) =>
      (`${dist.districtName}`)
        .toLowerCase()
        .includes(search)
    );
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




  errorMessage: any;
  saveBranch() {
    if (this.form.valid) {
      this.errorMessage = null;
      this.commonService.passParameter(ALERT_MESSAGES.SAVE_CONFIRM).then((confirmed) => {
        if (confirmed) {
          const rawValue = this.form.getRawValue();
          let payload: any = {};
          if (this.state.action === 'edit') {
            let sanctionByStr = '';
            if (this.role === 'ADMIN') {
              sanctionByStr = 'Admin';
            } else if (this.role === 'BRANCH_HEAD') {
              sanctionByStr = 'Branch Head';
            } else if (this.role) {
              sanctionByStr = this.role.replace(/_/g, ' ').replace(/\b\w/g, c => c.toUpperCase());
            } else {
              sanctionByStr = 'Admin';
            }

            payload = {
              id: rawValue.id,
              userId: rawValue.userId,
              branchId: rawValue.branchId,
              organizationId: rawValue.organizationId,
              sanctionDate: rawValue.sanctionDate ? moment(rawValue.sanctionDate).format('YYYY-MM-DD[T]HH:mm:ss') : null,
              sanctionRemark: rawValue.sanctionRemark,
              sanctionAmount: rawValue.sanctionAmount,
              staffRemark: rawValue.staffRemark,
              amount: rawValue.amount,
              status: rawValue.status,
              activeFlag: rawValue.activeFlag,
              sanctionBy: sanctionByStr
            };
          } else {
            payload = {
              userId: this.role === 'STAFF' ? this.localStorageData?.id : rawValue.userId,
              branchId: this.role !== 'ADMIN' ? this.localStorageData?.branchId : rawValue.branchId,
              organizationId: this.localStorageData?.organizationId || rawValue.organizationId,
              amount: rawValue.amount,
              staffRemark: rawValue.staffRemark,
              status: 'PENDING',
              activeFlag: 'Y'
            };
          }

          this.masterService.saveTrnExpense(payload).subscribe((resp: any) => {
            if (resp.status === 'SUCCESS') {
              history.back();
            } else {
              this.errorMessage = resp.message;
            }
          });
        }
      });
    } else {
      this.form.markAllAsTouched();
    }
  }
  onMobileInput(event: any) {
    const input = event.target as HTMLInputElement;
    input.value = input.value.replace(/[^0-9]/g, '');
  }


  goBack(action: any): void {
    this.commonService.goBack(action);
  }


  filteredOrganizationList: any[] = [];
  organizationList: any[] = [];
  userSearch: string = '';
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
    const search = this.userSearch.toLowerCase();
    this.filteredOrganizationList = this.organizationList.filter(user =>
      (`${user.organizationName}`)
        .toLowerCase()
        .includes(search)
    );
  }

  getBranchList() {
    const organizationId = JSON.parse(localStorage.getItem('currentUser') || '{}').organizationId;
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

  getEmployeeList(branchId: any) {
    if (!branchId) {
      this.employeeList = [];
      this.filteredEmployeeList = [];
      return;
    }
    this.masterService.getMyManagerList(branchId, 'yes').subscribe({
      next: (res: any) => {
        if (res) {
          this.employeeList = res || [];
          this.filteredEmployeeList = [...this.employeeList];
        }
      },
      error: (err: any) => {
        console.error('Error fetching employee list:', err);
      }
    });
  }

  filterEmployeeList() {
    const search = this.employeeSearch.toLowerCase();
    this.filteredEmployeeList = this.employeeList.filter(u =>
      (u.fullName || '')
        .toLowerCase()
        .includes(search)
    );
  }

}

