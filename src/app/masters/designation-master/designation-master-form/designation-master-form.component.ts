import { Component, OnInit } from '@angular/core';
import { FormBuilder, FormGroup, Validators } from '@angular/forms';
import { CommonService } from 'app/_services/common.service';
import { ALERT_MESSAGES } from 'app/_services/commons/common-static';
import { SharedModule } from 'app/_shared/shared.module';
import { MasterServiceService } from 'app/masters/_service/master-service.service';

@Component({
  selector: 'app-designation-master-form',
  standalone: true,
  imports: [SharedModule],
  templateUrl: './designation-master-form.component.html',
  styleUrl: './designation-master-form.component.scss'
})
export class DesignationMasterFormComponent implements OnInit {
  form!: FormGroup;
  state: any = {};
  errorMessage = '';

  organizationList: any[] = [];
  filteredOrganizationList: any[] = [];
  orgSearch = '';
  isSuperAdmin = false;

  departmentList: any[] = [];
  filteredDepartmentList: any[] = [];
  deptSearch = '';

  constructor(
    private fb: FormBuilder, 
    private commonService: CommonService, 
    private masterService: MasterServiceService
  ) { }

  ngOnInit(): void {
    this.state = history.state || { action: 'add', title: 'Add', row: {} };

    const currentUserStr = localStorage.getItem('currentUser');
    const currentUser = currentUserStr ? JSON.parse(currentUserStr) : null;
    const roles: string[] = (currentUser?.roles || []).map((r: any) => String(r).toUpperCase());
    this.isSuperAdmin = roles.some((r) => ['SUP-ADMIN', 'SUPERADMIN', 'SUPER_ADMIN'].includes(r));
    const defaultOrgId = currentUser?.organizationId || null;

    this.form = this.fb.group({
      id: [null],
      organizationId: [defaultOrgId, Validators.required],
      departmentId: [null, Validators.required],
      designation: ['', Validators.required],
      designationMr: [''],
      hierarchyNo: [null],
      description: [''],
      activeFlag: ['Y']
    });

    if (this.isSuperAdmin) {
      this.getOrganizationList(defaultOrgId);
    } else {
      if (defaultOrgId) {
        this.organizationList = [{ id: defaultOrgId, organizationName: currentUser?.organizationName || 'My Organization' }];
        this.filteredOrganizationList = [...this.organizationList];
        this.getDepartmentList(defaultOrgId);
      }
      this.form.get('organizationId')?.disable();
    }

    if (this.state.action === 'edit' && this.state.row?.id) {
      this.masterService.getDesignationById(this.state.row.id).subscribe({
        next: (res) => {
          if (res) {
            this.form.patchValue(res);
            if (!this.isSuperAdmin && defaultOrgId) {
              this.form.get('organizationId')?.setValue(defaultOrgId);
              this.getDepartmentList(defaultOrgId);
            } else if (res.organizationId) {
              this.getDepartmentList(res.organizationId);
            }
          }
        },
        error: (err) => {
          console.error(err);
          this.form.patchValue(this.state.row);
          if (defaultOrgId || this.state.row?.organizationId) {
            this.getDepartmentList(this.isSuperAdmin ? this.state.row.organizationId : defaultOrgId);
          }
        }
      });
    }
  }

  getOrganizationList(initialOrgId?: any) {
    this.masterService.getAllOrganization({ dropdown: true, activeFlag: 'Y' }).subscribe({
      next: (res: any) => {
        this.organizationList = res?.content || (Array.isArray(res) ? res : []);
        this.filteredOrganizationList = [...this.organizationList];

        const currentOrg = this.form.get('organizationId')?.value || initialOrgId;
        if (!currentOrg && this.organizationList.length === 1) {
          const autoOrgId = this.organizationList[0].id;
          this.form.get('organizationId')?.setValue(autoOrgId);
          this.getDepartmentList(autoOrgId);
        } else if (currentOrg) {
          this.getDepartmentList(currentOrg);
        }
      },
      error: (err) => {
        console.error('Error fetching organization list:', err);
      }
    });
  }

  onOrganizationChange(orgId: any) {
    this.form.get('departmentId')?.setValue(null);
    this.departmentList = [];
    this.filteredDepartmentList = [];
    if (orgId) {
      this.getDepartmentList(orgId);
    }
  }

  getDepartmentList(orgId: any) {
    this.masterService.getAllDepartment({ organizationId: orgId, dropdown: true, activeFlag: 'Y' }).subscribe({
      next: (res: any) => {
        this.departmentList = res?.content || (Array.isArray(res) ? res : []);
        this.filteredDepartmentList = [...this.departmentList];
      },
      error: (err) => {
        console.error('Error fetching department list:', err);
      }
    });
  }

  filterOrganizationList() {
    const term = (this.orgSearch || '').toLowerCase().trim();
    this.filteredOrganizationList = this.organizationList.filter(org =>
      org.organizationName?.toLowerCase().includes(term)
    );
  }

  filterDepartmentList() {
    const term = (this.deptSearch || '').toLowerCase().trim();
    this.filteredDepartmentList = this.departmentList.filter(dept =>
      dept.department?.toLowerCase().includes(term)
    );
  }

  saveState() {
    this.form.markAllAsTouched();
    if (this.form.invalid) return;

    this.commonService.passParameter(ALERT_MESSAGES.SAVE_CONFIRM).then((confirmed) => {
      if (confirmed) {
        this.errorMessage = '';
        this.masterService.saveDesignation(this.form.getRawValue()).subscribe({
          next: () => {
            this.masterService.showSuccess('Designation saved successfully!');
            history.back();
          },
          error: (err) => {
            console.error(err);
            this.errorMessage = err.error?.message || 'Failed to save designation.';
            this.masterService.showError(this.errorMessage);
          }
        });
      }
    });
  }

  goBack(action: any): void {
    this.commonService.goBack(action);
  }
}
