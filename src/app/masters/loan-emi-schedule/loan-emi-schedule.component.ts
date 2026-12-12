import { Component, OnInit } from '@angular/core';
import { Router } from '@angular/router';
import { SharedModule } from 'app/_shared/shared.module';
import { CommonService } from 'app/_services/common.service';
import { MasterServiceService } from 'app/masters/_service/master-service.service';
import Swal from 'sweetalert2';

@Component({
  selector: 'app-loan-emi-schedule',
  standalone: true,
  imports: [SharedModule],
  templateUrl: './loan-emi-schedule.component.html',
  styleUrl: './loan-emi-schedule.component.scss'
})
export class LoanEmiScheduleComponent implements OnInit {

  state: any = {};
  loanId!: number;
  loanName = '';
  emiList: any[] = [];
  contentLoaded = false;

  constructor(
    private router: Router,
    private commonService: CommonService,
    private masterService: MasterServiceService
  ) { }

  ngOnInit(): void {
    this.state = history.state;
    if (!this.state || !this.state.loanId) {
      this.masterService.showError('No loan selected. Redirecting back...');
      this.router.navigate(['/masters/loans']);
      return;
    }

    this.loanId = this.state.loanId;
    this.loanName = this.state.loanName || 'Loan Schedule';
    this.getSchedule();
  }

  getSchedule() {
    this.commonService.startLoader();
    this.masterService.getLoanEmiSchedule(this.loanId).subscribe(
      (res: any) => {
        this.emiList = res || [];
        this.contentLoaded = true;
      },
      (err) => {
        console.error(err);
      },
      () => {
        this.commonService.stopLoader();
      }
    );
  }

  payEmi(emi: any) {
    Swal.fire({
      title: 'Pay Installment',
      html:
        '<div style="text-align: left; margin-bottom: 8px;"><label style="font-weight: 600;">Paid Date</label></div>' +
        '<input id="pay-date" class="swal2-input" type="date" value="' + new Date().toISOString().substring(0, 10) + '" style="margin-top: 0; margin-bottom: 15px; width: 80%;">' +
        '<div style="text-align: left; margin-bottom: 8px;"><label style="font-weight: 600;">Paid Amount</label></div>' +
        '<input id="pay-amount" class="swal2-input" type="number" value="' + emi.expectedAmount + '" style="margin-top: 0; margin-bottom: 15px; width: 80%;">' +
        '<div style="text-align: left; margin-bottom: 8px;"><label style="font-weight: 600;">Debit From Bank Account</label></div>' +
        '<select id="pay-bank" class="swal2-input" style="margin-top: 0; margin-bottom: 15px; width: 80%; height: 50px;">' +
          '<option value="1">HDFC Bank A/c</option>' +
          '<option value="2">SBI Current A/c</option>' +
          '<option value="3">ICICI Cash Credit A/c</option>' +
        '</select>' +
        '<div style="text-align: left; margin-bottom: 8px;"><label style="font-weight: 600;">Transaction Ref / UTR / Receipt No</label></div>' +
        '<input id="pay-ref" class="swal2-input" type="text" placeholder="e.g. UTR123456789" style="margin-top: 0; margin-bottom: 15px; width: 80%;">',
      focusConfirm: false,
      showCancelButton: true,
      confirmButtonText: 'Confirm Payment',
      preConfirm: () => {
        const payDate = (document.getElementById('pay-date') as HTMLInputElement).value;
        const payAmount = (document.getElementById('pay-amount') as HTMLInputElement).value;
        const payBank = (document.getElementById('pay-bank') as HTMLSelectElement).value;
        const payRef = (document.getElementById('pay-ref') as HTMLInputElement).value;
        if (!payAmount) {
          Swal.showValidationMessage('Please enter paid amount');
        }
        return { paidDate: payDate, paidAmount: payAmount, bankId: payBank, refNo: payRef };
      }
    }).then((result) => {
      if (result.isConfirmed) {
        const data = result.value;
        const payload = {
          id: emi.id,
          paidAmount: data.paidAmount,
          paidDate: data.paidDate,
          actualBankAccountId: data.bankId,
          receiptAttachment: data.refNo
        };
        this.masterService.payLoanEmi(payload).subscribe((resp: any) => {
          let responseParsed = resp;
          if (typeof resp === 'string') {
            responseParsed = JSON.parse(resp);
          }
          if (responseParsed.status === 'success' || responseParsed.status === 'SUCCESS') {
            this.masterService.showSuccess('EMI Payment Registered');
            this.getSchedule();
          } else {
            this.masterService.showError(responseParsed.message || 'Failed to pay EMI');
          }
        });
      }
    });
  }

  bounceEmi(emi: any) {
    Swal.fire({
      title: 'Register Bounce',
      html:
        '<div style="text-align: left; margin-bottom: 8px;"><label style="font-weight: 600;">Bounce Reason</label></div>' +
        '<input id="bounce-reason" class="swal2-input" type="text" placeholder="e.g. Insufficient Balance" style="margin-top: 0; margin-bottom: 15px; width: 80%;">' +
        '<div style="text-align: left; margin-bottom: 8px;"><label style="font-weight: 600;">Penalty / Charges</label></div>' +
        '<input id="penalty" class="swal2-input" type="number" value="500" style="margin-top: 0; margin-bottom: 15px; width: 80%;">',
      focusConfirm: false,
      showCancelButton: true,
      confirmButtonText: 'Register Bounce',
      preConfirm: () => {
        const reason = (document.getElementById('bounce-reason') as HTMLInputElement).value;
        const penalty = (document.getElementById('penalty') as HTMLInputElement).value;
        if (!reason) {
          Swal.showValidationMessage('Please enter bounce reason');
        }
        return { reason: reason, penalty: penalty };
      }
    }).then((result) => {
      if (result.isConfirmed) {
        const data = result.value;
        const payload = {
          id: emi.id,
          bounceReason: data.reason,
          penaltyAmount: data.penalty
        };
        this.masterService.bounceLoanEmi(payload).subscribe((resp: any) => {
          let responseParsed = resp;
          if (typeof resp === 'string') {
            responseParsed = JSON.parse(resp);
          }
          if (responseParsed.status === 'success' || responseParsed.status === 'SUCCESS') {
            this.masterService.showSuccess('EMI Bounce Registered');
            this.getSchedule();
          } else {
            this.masterService.showError(responseParsed.message || 'Failed to bounce EMI');
          }
        });
      }
    });
  }

  getStatusClass(status: string): string {
    switch (status) {
      case 'PAID': return 'badge bg-success';
      case 'PENDING': return 'badge bg-warning text-dark';
      case 'BOUNCED': return 'badge bg-danger';
      case 'FORCE_CLOSED': return 'badge bg-secondary';
      default: return 'badge bg-info text-dark';
    }
  }

  getBankName(bankId: number): string {
    switch (Number(bankId)) {
      case 1: return 'HDFC Bank';
      case 2: return 'SBI Bank';
      case 3: return 'ICICI Bank';
      default: return 'Other Bank';
    }
  }

  goBack(): void {
    this.router.navigate(['/masters/loans']);
  }
}
