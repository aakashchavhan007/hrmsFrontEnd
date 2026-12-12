import { Component, OnInit } from '@angular/core';
import { Router } from '@angular/router';
import { FormBuilder, FormGroup, Validators } from '@angular/forms';
import { CommonService } from 'app/_services/common.service';
import { ALERT_MESSAGES } from 'app/_services/commons/common-static';
import { SharedModule } from 'app/_shared/shared.module';
import { MasterServiceService } from 'app/masters/_service/master-service.service';

@Component({
  selector: 'app-loan-form',
  standalone: true,
  imports: [SharedModule],
  templateUrl: './loan-form.component.html',
  styleUrl: './loan-form.component.scss'
})
export class LoanFormComponent implements OnInit {

  form!: FormGroup;
  state: any = {};
  localStorageData: any = null;
  errorMessage: any;
  
  emisList: any[] = [];
  loanTypes: string[] = ['MACHINE', 'SHOP', 'PERSONAL', 'VEHICLE', 'BUSINESS', 'OTHER'];
  frequencies: string[] = ['MONTHLY', 'QUARTERLY', 'HALF_YEARLY', 'YEARLY'];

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
      loanName: ['', Validators.required],
      loanAccountNumber: ['', Validators.required],
      lenderName: ['', Validators.required],
      loanType: ['MACHINE', Validators.required],
      loanAmount: [null, [Validators.required, Validators.min(1)]],
      interestRate: [null, [Validators.required, Validators.min(0)]],
      tenureMonths: [null, [Validators.required, Validators.min(1)]],
      startDate: [new Date().toISOString().substring(0, 10), Validators.required],
      emiFrequency: ['MONTHLY', Validators.required],
      emiAmount: [null, [Validators.required, Validators.min(1)]],
      debitBankAccountId: [1], // Default placeholder bank
      alreadyPaidEmis: [0, [Validators.min(0)]],
      branchId: [this.localStorageData?.branchId || 1],
      organizationId: [this.localStorageData?.organizationId || 1],
      status: ['ACTIVE'],
      forceCloseDate: [null],
      forceCloseAmount: [null],
      forceCloseRemarks: [null]
    });

    if (this.state.action === 'edit' && this.state.row) {
      this.form.patchValue(this.state.row);
      // Fetch existing schedule
      this.masterService.getLoanEmiSchedule(this.state.row.id).subscribe((res: any) => {
        this.emisList = res || [];
      });
    }
  }

  generateSchedule() {
    const loanAmount = this.form.get('loanAmount')?.value;
    const tenure = this.form.get('tenureMonths')?.value;
    const emiAmount = this.form.get('emiAmount')?.value;
    const startDateStr = this.form.get('startDate')?.value;
    const frequency = this.form.get('emiFrequency')?.value;
    const alreadyPaid = this.form.get('alreadyPaidEmis')?.value || 0;

    if (!loanAmount || !tenure || !emiAmount || !startDateStr) {
      this.masterService.showError('Please fill Loan Amount, Tenure, EMI Amount, and Start Date first');
      return;
    }

    const startDate = new Date(startDateStr);
    let stepMonths = 1;
    if (frequency === 'QUARTERLY') stepMonths = 3;
    else if (frequency === 'HALF_YEARLY') stepMonths = 6;
    else if (frequency === 'YEARLY') stepMonths = 12;

    this.emisList = [];
    let currentDate = new Date(startDate.getTime());

    for (let i = 1; i <= tenure; i++) {
      const isPaid = i <= alreadyPaid;
      
      // Format date to YYYY-MM-DD
      const dateStr = currentDate.toISOString().substring(0, 10);
      
      this.emisList.push({
        installmentNo: i,
        dueDate: dateStr,
        expectedAmount: emiAmount,
        paidAmount: isPaid ? emiAmount : 0.0,
        paidDate: isPaid ? dateStr : null,
        paymentStatus: isPaid ? 'PAID' : 'PENDING',
        penaltyAmount: 0.0,
        bounceReason: '',
        receiptAttachment: '',
        actualBankAccountId: isPaid ? this.form.get('debitBankAccountId')?.value : null
      });

      // Advance date
      currentDate.setMonth(currentDate.getMonth() + stepMonths);
    }
  }

  saveState() {
    if (this.form.invalid) {
      this.masterService.showError('Please fill all required fields in the form');
      return;
    }

    if (this.emisList.length === 0) {
      this.masterService.showError('Please generate the EMI Schedule first');
      return;
    }

    // Optional Validation: check if total of EMIs equals loanAmount plus interest, or just warning if mismatch
    const totalExpected = this.emisList.reduce((sum, item) => sum + (Number(item.expectedAmount) || 0), 0);
    const loanAmt = this.form.get('loanAmount')?.value;
    if (totalExpected < loanAmt) {
      this.masterService.showError('Warning: Total expected EMI amount (₹' + totalExpected + ') is less than the Principal Loan Amount (₹' + loanAmt + ')');
      return;
    }

    this.commonService.passParameter(ALERT_MESSAGES.SAVE_CONFIRM).then((confirmed) => {
      if (confirmed) {
        this.errorMessage = '';
        const payload = this.form.getRawValue();
        payload.emis = this.emisList;

        this.masterService.saveLoan(payload).subscribe((resp: any) => {
          let responseParsed = resp;
          if (typeof resp === 'string') {
            responseParsed = JSON.parse(resp);
          }
          if (responseParsed.status === 'success' || responseParsed.status === 'SUCCESS') {
            this.router.navigate(['/masters/loans']);
          } else {
            this.errorMessage = responseParsed.message || 'Failed to save loan';
          }
        }, (error) => {
          this.errorMessage = error.error?.message || 'An error occurred while saving';
        });
      }
    });
  }

  goBack(action: any): void {
    this.router.navigate(['/masters/loans']);
  }
}
