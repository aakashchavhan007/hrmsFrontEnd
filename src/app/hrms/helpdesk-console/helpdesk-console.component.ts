import { CommonModule } from '@angular/common';
import { Component, OnInit } from '@angular/core';
import { FormsModule } from '@angular/forms';
import { MatButtonModule } from '@angular/material/button';
import { MatIconModule } from '@angular/material/icon';
import { finalize } from 'rxjs';
import { SnackbarMessageService } from 'app/_services/snackbar-message.service';
import { EmployeePortalService } from 'app/employee-portal/employee-portal.service';

@Component({
  selector: 'app-helpdesk-console',
  standalone: true,
  imports: [CommonModule, FormsModule, MatIconModule, MatButtonModule],
  templateUrl: './helpdesk-console.component.html',
  styleUrls: ['./helpdesk-console.component.scss'],
})
export class HelpdeskConsoleComponent implements OnInit {
  loading = true;
  loadingThread = false;
  savingUpdate = false;
  sendingReply = false;

  statusFilter = 'ALL';
  categoryFilter = 'ALL';
  priorityFilter = 'ALL';
  searchTerm = '';

  summary: any = {};
  tickets: any[] = [];
  assignees: any[] = [];

  showManageModal = false;
  activeTicket: any = null;
  comments: any[] = [];

  manageDraft = {
    status: 'OPEN',
    priority: 'MEDIUM',
    assignedToUserId: null as number | null,
    resolutionNote: '',
  };

  replyMessage = '';
  internalNote = false;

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
    this.loadAssignees();
  }

  loadAssignees(): void {
    this.portalService.getReportingManagers().subscribe({
      next: (list) => {
        this.assignees = Array.isArray(list) ? list : [];
      },
      error: () => {
        this.assignees = [];
      },
    });
  }

  loadTickets(): void {
    this.loading = true;
    this.portalService
      .getAdminHelpdeskTickets({
        status: this.statusFilter,
        category: this.categoryFilter,
        priority: this.priorityFilter,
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
          this.snackbar.showError('Unable to load helpdesk ticket queue.');
        },
      });
  }

  openManageModal(ticket: any): void {
    this.activeTicket = ticket;
    this.comments = [];
    this.replyMessage = '';
    this.internalNote = false;
    this.manageDraft = {
      status: ticket.status || 'OPEN',
      priority: ticket.priority || 'MEDIUM',
      assignedToUserId: ticket.assignedToUserId ?? null,
      resolutionNote: ticket.resolutionNote || '',
    };
    this.showManageModal = true;
    this.loadingThread = true;

    this.portalService
      .getHelpdeskTicketThread(ticket.id)
      .pipe(finalize(() => (this.loadingThread = false)))
      .subscribe({
        next: (res) => {
          if (res?.ticket) {
            this.activeTicket = res.ticket;
            this.manageDraft = {
              status: res.ticket.status || 'OPEN',
              priority: res.ticket.priority || 'MEDIUM',
              assignedToUserId: res.ticket.assignedToUserId ?? null,
              resolutionNote: res.ticket.resolutionNote || '',
            };
          }
          this.comments = Array.isArray(res?.comments) ? res.comments : [];
        },
        error: () => {
          this.snackbar.showError('Unable to load ticket details.');
        },
      });
  }

  saveTicketUpdate(): void {
    if (!this.activeTicket) return;
    this.savingUpdate = true;
    this.portalService
      .updateAdminHelpdeskTicket(this.activeTicket.id, {
        status: this.manageDraft.status,
        priority: this.manageDraft.priority,
        assignedToUserId: this.manageDraft.assignedToUserId,
        resolutionNote: this.manageDraft.resolutionNote,
      })
      .pipe(finalize(() => (this.savingUpdate = false)))
      .subscribe({
        next: (res) => {
          this.snackbar.showSuccess(res?.message || 'Ticket updated.');
          if (res?.ticket) {
            this.activeTicket = res.ticket;
          }
          this.comments = Array.isArray(res?.comments) ? res.comments : this.comments;
          this.loadTickets();
        },
        error: (err) => {
          this.snackbar.showError(err?.error?.message || 'Unable to update ticket.');
        },
      });
  }

  sendReply(): void {
    const message = (this.replyMessage || '').trim();
    if (!message || !this.activeTicket) return;

    this.sendingReply = true;
    this.portalService
      .addHelpdeskComment(this.activeTicket.id, {
        message,
        internal: this.internalNote,
      })
      .pipe(finalize(() => (this.sendingReply = false)))
      .subscribe({
        next: (res) => {
          if (res?.ticket) {
            this.activeTicket = res.ticket;
            this.manageDraft.status = res.ticket.status;
          }
          this.comments = Array.isArray(res?.comments) ? res.comments : this.comments;
          this.replyMessage = '';
          this.internalNote = false;
          this.loadTickets();
        },
        error: (err) => {
          this.snackbar.showError(err?.error?.message || 'Unable to post reply.');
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
