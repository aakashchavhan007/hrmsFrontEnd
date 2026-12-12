import { Component, Inject, OnInit } from '@angular/core';
import { FormBuilder, FormGroup, Validators } from '@angular/forms';
import { MAT_DIALOG_DATA, MatDialogRef } from '@angular/material/dialog';
import { MasterServiceService } from 'app/masters/_service/master-service.service';
import { SharedModule } from 'app/_shared/shared.module';
import moment from 'moment';

export interface ShiftAssignmentDialogData {
  isEdit: boolean;
  assignment?: any;
  orgId: number;
  branchId: number;
}

@Component({
  selector: 'app-shift-assignment-dialog',
  standalone: true,
  imports: [SharedModule],
  templateUrl: './shift-assignment-dialog.component.html',
  styleUrls: ['./shift-assignment-dialog.component.scss']
})
export class ShiftAssignmentDialogComponent implements OnInit {
  form!: FormGroup;
  employeesList: any[] = [];
  filteredEmployeesList: any[] = [];
  employeeSearch: string = '';

  shiftsList: any[] = [];
  selectedShiftDetails: any = null;
  errorMessage: string = '';

  constructor(
    private fb: FormBuilder,
    private masterService: MasterServiceService,
    public dialogRef: MatDialogRef<ShiftAssignmentDialogComponent>,
    @Inject(MAT_DIALOG_DATA) public data: ShiftAssignmentDialogData
  ) {}

  ngOnInit(): void {
    const a = this.data.assignment || {};
    this.form = this.fb.group({
      employeeId: [a.employeeId || '', [Validators.required]],
      shiftId: [a.shiftId || '', [Validators.required]],
      effectiveFrom: [a.effectiveFrom ? moment(a.effectiveFrom, 'YYYY-MM-DD').toDate() : new Date(), [Validators.required]],
      effectiveTo: [a.effectiveTo ? moment(a.effectiveTo, 'YYYY-MM-DD').toDate() : null]
    });

    this.loadEmployees();
    this.loadShifts();

    this.form.get('shiftId')?.valueChanges.subscribe(sId => {
      this.selectedShiftDetails = this.shiftsList.find(s => s.id === sId) || null;
    });
  }

  loadEmployees(): void {
    const params: any = {
      activeFlag: 'Y',
      pageSize: 10000
    };
    if (this.data.orgId) params.organizationId = this.data.orgId;
    if (this.data.branchId) params.branchId = this.data.branchId;

    this.masterService.getAllEmployee(params).subscribe({
      next: (res: any) => {
        const raw = Array.isArray(res) ? res : (res?.content || []);
        this.employeesList = raw.map((e: any) => {
          const fullName = [e.firstName, e.middleName, e.lastName].filter(Boolean).join(' ') || `${e.firstName || ''} ${e.lastName || ''}`.trim();
          return {
            id: e.id,
            userId: e.userId,
            fullName: fullName || e.employeeCode || `Employee #${e.id}`,
            employeeCode: e.employeeCode || '',
            departmentName: e.departmentName || '',
            designationName: e.designationName || ''
          };
        }).sort((a: any, b: any) => a.fullName.localeCompare(b.fullName));

        this.filteredEmployeesList = [...this.employeesList];

        if (this.data.assignment?.employeeId) {
          this.form.get('employeeId')?.setValue(this.data.assignment.employeeId);
        }
      },
      error: (err) => console.error('Error fetching employees for shift assignment:', err)
    });
  }

  filterEmployees(): void {
    const term = (this.employeeSearch || '').toLowerCase().trim();
    if (!term) {
      this.filteredEmployeesList = [...this.employeesList];
      return;
    }
    this.filteredEmployeesList = this.employeesList.filter(e =>
      e.fullName.toLowerCase().includes(term) ||
      (e.employeeCode && e.employeeCode.toLowerCase().includes(term))
    );
  }

  loadShifts(): void {
    this.masterService.getAllActiveShifts(this.data.orgId, this.data.branchId).subscribe({
      next: (res: any) => {
        this.shiftsList = Array.isArray(res) ? res : (res?.content || []);
        if (this.data.assignment?.shiftId) {
          this.form.get('shiftId')?.setValue(this.data.assignment.shiftId);
          this.selectedShiftDetails = this.shiftsList.find(s => s.id === this.data.assignment.shiftId) || null;
        }
      },
      error: (err) => console.error('Error fetching active shifts:', err)
    });
  }

  onSave(): void {
    this.errorMessage = '';
    if (this.form.invalid) {
      this.form.markAllAsTouched();
      return;
    }

    const val = this.form.value;
    const fromStr = moment(val.effectiveFrom).format('YYYY-MM-DD');
    const toStr = val.effectiveTo ? moment(val.effectiveTo).format('YYYY-MM-DD') : null;

    if (toStr && moment(toStr).isBefore(moment(fromStr))) {
      this.errorMessage = 'Effective To date cannot be before Effective From date';
      return;
    }

    const payload = {
      id: this.data.assignment?.id || null,
      employeeId: Number(val.employeeId),
      shiftId: Number(val.shiftId),
      orgId: this.data.orgId,
      branchId: this.data.branchId,
      effectiveFrom: fromStr,
      effectiveTo: toStr,
      activeFlag: this.data.assignment?.activeFlag || 'Y'
    };

    this.dialogRef.close(payload);
  }

  onClose(): void {
    this.dialogRef.close(null);
  }
}
