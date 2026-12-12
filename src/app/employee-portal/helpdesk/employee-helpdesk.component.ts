import { CommonModule } from '@angular/common';
import { Component, OnInit } from '@angular/core';
import { FormsModule } from '@angular/forms';
import { MatButtonModule } from '@angular/material/button';
import { MatIconModule } from '@angular/material/icon';
import { finalize } from 'rxjs';
import { SnackbarMessageService } from 'app/_services/snackbar-message.service';
import { EmployeePortalService } from '../employee-portal.service';

@Component({
  selector: 'app-employee-helpdesk',
  standalone: true,
  imports: [CommonModule, FormsModule, MatIconModule, MatButtonModule],
  templateUrl: './employee-helpdesk.component.html',
  styleUrls: ['./employee-helpdesk.component.scss'],
})
export class EmployeeHelpdeskComponent implements OnInit {
  loading = true;
  submitting = false;
  loadingThread = false;
  sendingReply = false;
  updatingStatus = false;

  statusFilter = 'ALL';
  categoryFilter = 'ALL';
  searchTerm = '';

  summary: any = {};
  tickets: any[] = [];

  showCreateModal = false;
  showThreadModal = false;

  draft = {
    category: 'Payroll & Salary',
    priority: 'MEDIUM',
    subject: '',
    description: '',
  };

  activeTicket: any = null;
  comments: any[] = [];
  replyMessage = '';
  closingRating = 5;
  reopenReason = '';

  readonly categories = [
    'Payroll & Salary',
    'Leave & Attendance',
    'IT Hardware / Software',
    'HR Policies & Letters',
    'Expense & Reimbursement',
    'Other',
  ];

  readonly priorities = ['LOW', 'MEDIUM', 'HIGH', 'URGENT'];
  readonly statuses = ['OPEN', 'IN_PROGRESS', 'WAITING_EMPLOYEE', 'RESOLVED', 'CLOSED'];

  constructor(
    private portalService: EmployeePortalService,
    private snackbar: SnackbarMessageService
  ) {}

  ngOnInit(): void {
    this.loadTickets();
  }

  loadTickets(): void {
    this.loading = true;
    this.portalService
      .getMyHelpdeskTickets({
        status: this.statusFilter,
        category: this.categoryFilter,
        search: this.searchTerm,
      })
      .pipe(finalize(() => (this.loading = false)))
      .subscribe({
        next: (res) => {
          this.summary = res?.summary || {};
          this.tickets = Array.isArray(res?.items) ? res.items : [];
        },
        error: () => {
          this.tickets = [];
          this.snackbar.showError('Unable to load your helpdesk tickets.');
        },
      });
  }

  openCreateModal(): void {
    this.draft = {
      category: 'Payroll & Salary',
      priority: 'MEDIUM',
      subject: '',
      description: '',
    };
    this.showCreateModal = true;
  }

  submitTicket(): void {
    const subject = (this.draft.subject || '').trim();
    const description = (this.draft.description || '').trim();
    if (!subject || !description) {
      this.snackbar.showWarning('Please provide both ticket subject and description.');
      return;
    }

    this.submitting = true;
    this.portalService
      .submitHelpdeskTicket({
        subject,
        description,
        category: this.draft.category,
        priority: this.draft.priority,
      })
      .pipe(finalize(() => (this.submitting = false)))
      .subscribe({
        next: (res) => {
          this.snackbar.showSuccess(res?.message || 'Support ticket submitted.');
          this.showCreateModal = false;
          this.loadTickets();
        },
        error: (err) => {
          this.snackbar.showError(err?.error?.message || 'Unable to submit support ticket.');
        },
      });
  }

  openThread(ticket: any): void {
    this.activeTicket = ticket;
    this.comments = [];
    this.replyMessage = '';
    this.reopenReason = '';
    this.closingRating = ticket?.satisfactionRating || 5;
    this.showThreadModal = true;
    this.loadingThread = true;

    this.portalService
      .getHelpdeskTicketThread(ticket.id)
      .pipe(finalize(() => (this.loadingThread = false)))
      .subscribe({
        next: (res) => {
          this.activeTicket = res?.ticket || ticket;
          this.comments = Array.isArray(res?.comments) ? res.comments : [];
        },
        error: () => {
          this.snackbar.showError('Unable to load ticket conversation.');
        },
      });
  }

  sendReply(): void {
    const message = (this.replyMessage || '').trim();
    if (!message || !this.activeTicket) {
      return;
    }

    this.sendingReply = true;
    this.portalService
      .addHelpdeskComment(this.activeTicket.id, { message })
      .pipe(finalize(() => (this.sendingReply = false)))
      .subscribe({
        next: (res) => {
          this.activeTicket = res?.ticket || this.activeTicket;
          this.comments = Array.isArray(res?.comments) ? res.comments : this.comments;
          this.replyMessage = '';
          this.loadTickets();
        },
        error: (err) => {
          this.snackbar.showError(err?.error?.message || 'Unable to post reply.');
        },
      });
  }

  closeTicket(): void {
    if (!this.activeTicket) return;
    this.updatingStatus = true;
    this.portalService
      .closeHelpdeskTicket(this.activeTicket.id, { rating: this.closingRating })
      .pipe(finalize(() => (this.updatingStatus = false)))
      .subscribe({
        next: (res) => {
          this.snackbar.showSuccess(res?.message || 'Ticket closed.');
          this.activeTicket = res?.ticket || this.activeTicket;
          this.comments = Array.isArray(res?.comments) ? res.comments : this.comments;
          this.loadTickets();
        },
        error: (err) => {
          this.snackbar.showError(err?.error?.message || 'Unable to close ticket.');
        },
      });
  }

  reopenTicket(): void {
    if (!this.activeTicket) return;
    this.updatingStatus = true;
    this.portalService
      .reopenHelpdeskTicket(this.activeTicket.id, { reason: this.reopenReason })
      .pipe(finalize(() => (this.updatingStatus = false)))
      .subscribe({
        next: (res) => {
          this.snackbar.showSuccess(res?.message || 'Ticket reopened.');
          this.activeTicket = res?.ticket || this.activeTicket;
          this.comments = Array.isArray(res?.comments) ? res.comments : this.comments;
          this.reopenReason = '';
          this.loadTickets();
        },
        error: (err) => {
          this.snackbar.showError(err?.error?.message || 'Unable to reopen ticket.');
        },
      });
  }

  formatStatus(status: string): string {
    return (status || 'OPEN').replace(/_/g, ' ');
  }

  priorityClass(priority: string): string {
    switch ((priority || '').toUpperCase()) {
      case 'URGENT':
        return 'bg-danger text-white';
      case 'HIGH':
        return 'bg-warning-subtle text-warning border border-warning';
      case 'LOW':
        return 'bg-light text-secondary border';
      default:
        return 'bg-info-subtle text-info';
    }
  }

  statusClass(status: string): string {
    switch ((status || '').toUpperCase()) {
      case 'OPEN':
        return 'bg-primary-subtle text-primary';
      case 'IN_PROGRESS':
        return 'bg-info-subtle text-info';
      case 'WAITING_EMPLOYEE':
        return 'bg-warning-subtle text-warning';
      case 'RESOLVED':
        return 'bg-success-subtle text-success';
      case 'CLOSED':
        return 'bg-secondary-subtle text-secondary';
      default:
        return 'bg-light text-dark';
    }
  }
}
