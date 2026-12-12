import { Component, OnInit } from '@angular/core';
import { FormBuilder, FormGroup, Validators } from '@angular/forms';
import { CommonService } from 'app/_services/common.service';
import { ALERT_MESSAGES } from 'app/_services/commons/common-static';
import { SharedModule } from 'app/_shared/shared.module';
import { MasterServiceService } from 'app/masters/_service/master-service.service';

@Component({
  selector: 'app-bank-branch-form',
  standalone: true,
  imports: [SharedModule],
  templateUrl: './bank-branch-form.component.html',
  styleUrl: './bank-branch-form.component.scss'
})
export class BankBranchFormComponent implements OnInit {
  form!: FormGroup;
  state: any = {};
  errorMessage = '';
  banksList: any[] = [];
  filteredBanksList: any[] = [];
  bankSearch = '';

  constructor(
    private fb: FormBuilder, 
    private commonService: CommonService, 
    private masterService: MasterServiceService
  ) { }

  ngOnInit(): void {
    this.state = history.state || { action: 'add', title: 'Add', row: {} };

    this.form = this.fb.group({
      id: [null],
      bankId: [null, Validators.required],
      branchName: ['', Validators.required],
      ifscCode: ['', [Validators.required, Validators.pattern(/^[A-Z]{4}0[A-Z0-9]{6}$/)]],
      activeFlag: ['Y']
    });

    this.getBanksList();

    if (this.state.action === 'edit' && this.state.row?.id) {
      this.masterService.getBankBranchById(this.state.row.id).subscribe({
        next: (res) => {
          if (res) this.form.patchValue(res);
        },
        error: (err) => {
          console.error(err);
          // Fallback
          this.form.patchValue(this.state.row);
        }
      });
    }
  }

  getBanksList() {
    this.masterService.getAllBank({ dropdown: true, activeFlag: 'Y' }).subscribe({
      next: (res: any) => {
        let list = [];
        if (res && res.content) {
          list = res.content || [];
        } else {
          list = res || [];
        }
        this.banksList = list;
        this.filteredBanksList = [...this.banksList];
      },
      error: (err) => {
        console.error(err);
      }
    });
  }

  filterBanks() {
    const search = this.bankSearch.toLowerCase();
    this.filteredBanksList = this.banksList.filter(b =>
      b.bankName.toLowerCase().includes(search)
    );
  }

  saveState() {
    this.form.markAllAsTouched();
    if (this.form.invalid) return;

    this.commonService.passParameter(ALERT_MESSAGES.SAVE_CONFIRM).then((confirmed) => {
      if (confirmed) {
        this.errorMessage = '';
        this.masterService.saveBankBranch(this.form.getRawValue()).subscribe({
          next: (resp: any) => {
            this.masterService.showSuccess('Bank Branch saved successfully!');
            history.back();
          },
          error: (err) => {
            console.error(err);
            this.errorMessage = err.error?.message || 'Failed to save branch.';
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
