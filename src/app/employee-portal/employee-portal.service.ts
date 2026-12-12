import { Injectable } from '@angular/core';
import { HttpClient } from '@angular/common/http';
import { BehaviorSubject, Observable, tap } from 'rxjs';
import { environment } from 'environments/environment';

@Injectable({
  providedIn: 'root',
})
export class EmployeePortalService {
  private readonly baseUrl = `${environment.apiUrl}/api/employee-portal`;

  private clockStatusSubject = new BehaviorSubject<any>(null);
  public clockStatus$ = this.clockStatusSubject.asObservable();

  constructor(private http: HttpClient) {}

  getMyProfile(): Observable<any> {
    return this.http.get<any>(`${this.baseUrl}/profile`);
  }

  updateMyProfile(payload: any): Observable<any> {
    return this.http.put<any>(`${this.baseUrl}/profile`, payload);
  }

  uploadProfilePhoto(file: File): Observable<any> {
    const fd = new FormData();
    fd.append('file', file);
    return this.http.post<any>(`${this.baseUrl}/profile-photo`, fd);
  }

  getMyDocuments(): Observable<any[]> {
    return this.http.get<any[]>(`${this.baseUrl}/documents`);
  }

  uploadMyDocument(params: {
    file: File;
    category: 'Identity' | 'Other';
    documentType: string;
    documentNumber?: string;
    notes?: string;
  }): Observable<any> {
    const fd = new FormData();
    fd.append('file', params.file);
    fd.append('category', params.category);
    fd.append('documentType', params.documentType);
    fd.append('documentNumber', params.documentNumber || '');
    fd.append('notes', params.notes || '');
    return this.http.post<any>(`${this.baseUrl}/documents`, fd);
  }

  deleteMyDocument(id: number): Observable<any> {
    return this.http.delete<any>(`${this.baseUrl}/documents/${id}`);
  }

  updateMyDocument(
    id: number,
    params: {
      file?: File | null;
      category: 'Identity' | 'Other';
      documentType: string;
      documentNumber?: string;
      notes?: string;
    }
  ): Observable<any> {
    const fd = new FormData();
    if (params.file) {
      fd.append('file', params.file);
    }
    fd.append('category', params.category);
    fd.append('documentType', params.documentType);
    fd.append('documentNumber', params.documentNumber || '');
    fd.append('notes', params.notes || '');
    return this.http.put<any>(`${this.baseUrl}/documents/${id}`, fd);
  }

  searchDirectory(search: string): Observable<any[]> {
    return this.http.get<any[]>(`${this.baseUrl}/directory`, {
      params: { search: search || '' },
    });
  }

  cancelMyLeave(id: number): Observable<any> {
    return this.http.post<any>(`${this.baseUrl}/leave/cancel/${id}`, {});
  }

  getClockStatus(): Observable<any> {
    return this.http.get<any>(`${this.baseUrl}/clock-status`).pipe(
      tap((res) => this.clockStatusSubject.next(res))
    );
  }

  clockIn(): Observable<any> {
    return this.http.post<any>(`${this.baseUrl}/clock-in`, {}).pipe(
      tap(() => this.refreshClockStatusSilent())
    );
  }

  clockOut(): Observable<any> {
    return this.http.post<any>(`${this.baseUrl}/clock-out`, {}).pipe(
      tap(() => this.refreshClockStatusSilent())
    );
  }

  private refreshClockStatusSilent(): void {
    this.http.get<any>(`${this.baseUrl}/clock-status`).subscribe({
      next: (res) => this.clockStatusSubject.next(res),
      error: () => {},
    });
  }

  getAttendanceDetail(yearMonth: number): Observable<any> {
    return this.http.get<any>(`${this.baseUrl}/attendance-detail?yearMonth=${yearMonth}`);
  }

  getMyPayroll(): Observable<any> {
    return this.http.get<any>(`${this.baseUrl}/payroll`);
  }

  submitRegularization(payload: {
    attendanceDate: string;
    requestType: string;
    requestedInTime: string;
    requestedOutTime: string;
    reason: string;
  }): Observable<any> {
    return this.http.post<any>(`${environment.apiUrl}/api/hrms/regularization/submit`, payload);
  }

  getMyRegularizations(): Observable<any[]> {
    return this.http.get<any[]>(`${environment.apiUrl}/api/hrms/regularization/my`);
  }

  cancelRegularization(id: number): Observable<any> {
    return this.http.post<any>(`${environment.apiUrl}/api/hrms/regularization/cancel/${id}`, {});
  }

  getMyTeam(): Observable<any> {
    return this.http.get<any>(`${this.baseUrl}/my-team`);
  }

  getOrgChart(): Observable<any> {
    return this.http.get<any>(`${this.baseUrl}/org-chart`);
  }

  getReportingManagers(organizationId?: any): Observable<any[]> {
    const params: any = {};
    if (organizationId != null) {
      params.organizationId = organizationId;
    }
    return this.http.get<any[]>(`${this.baseUrl}/managers`, { params });
  }

  getMyPayslipDetail(yearMonth: number): Observable<any> {
    return this.http.get<any>(`${this.baseUrl}/payslip/${yearMonth}`);
  }

  downloadMyPayslipPdf(yearMonth: number): Observable<any> {
    return this.http.get<any>(`${this.baseUrl}/payslip/${yearMonth}/pdf`);
  }

  submitExitRequest(payload: any): Observable<any> {
    return this.http.post<any>(`${environment.apiUrl}/api/hrms/exit/submit`, payload);
  }

  getMyExitRequests(): Observable<any[]> {
    return this.http.get<any[]>(`${environment.apiUrl}/api/hrms/exit/my`);
  }

  withdrawExitRequest(id: number): Observable<any> {
    return this.http.post<any>(`${environment.apiUrl}/api/hrms/exit/withdraw/${id}`, {});
  }

  submitExitFeedback(id: number, exitInterviewFeedback: string): Observable<any> {
    return this.http.post<any>(`${environment.apiUrl}/api/hrms/exit/feedback/${id}`, { exitInterviewFeedback });
  }

  getExitList(status?: string): Observable<any[]> {
    const params: any = {};
    if (status) {
      params.status = status;
    }
    return this.http.get<any[]>(`${environment.apiUrl}/api/hrms/exit/list`, { params });
  }

  reviewExitRequest(id: number, payload: { action: string; remark?: string; approvedLastWorkingDate?: string }): Observable<any> {
    return this.http.post<any>(`${environment.apiUrl}/api/hrms/exit/review/${id}`, payload);
  }

  updateExitClearance(id: number, payload: any): Observable<any> {
    return this.http.post<any>(`${environment.apiUrl}/api/hrms/exit/clearance/${id}`, payload);
  }

  completeExitRequest(id: number): Observable<any> {
    return this.http.post<any>(`${environment.apiUrl}/api/hrms/exit/complete/${id}`, {});
  }

  downloadExitLetterPdf(id: number): Observable<any> {
    return this.http.get<any>(`${environment.apiUrl}/api/hrms/exit/letter/${id}/pdf`);
  }

  getMyAssets(): Observable<any> {
    return this.http.get<any>(`${environment.apiUrl}/api/hrms/assets/my`);
  }

  acknowledgeAsset(id: number): Observable<any> {
    return this.http.post<any>(`${environment.apiUrl}/api/hrms/assets/acknowledge/${id}`, {});
  }

  getAllAssets(params?: { status?: string; category?: string; search?: string }): Observable<any> {
    const cleanParams: any = {};
    if (params?.status) cleanParams.status = params.status;
    if (params?.category) cleanParams.category = params.category;
    if (params?.search) cleanParams.search = params.search;
    return this.http.get<any>(`${environment.apiUrl}/api/hrms/assets/list`, { params: cleanParams });
  }

  saveAsset(payload: any): Observable<any> {
    return this.http.post<any>(`${environment.apiUrl}/api/hrms/assets/save`, payload);
  }

  assignAsset(id: number, payload: any): Observable<any> {
    return this.http.post<any>(`${environment.apiUrl}/api/hrms/assets/assign/${id}`, payload);
  }

  returnAsset(id: number, payload: any): Observable<any> {
    return this.http.post<any>(`${environment.apiUrl}/api/hrms/assets/return/${id}`, payload);
  }

  deleteAsset(id: number): Observable<any> {
    return this.http.delete<any>(`${environment.apiUrl}/api/hrms/assets/${id}`);
  }

  getAssetHistory(assetId?: number): Observable<any[]> {
    const params: any = assetId != null ? { assetId } : {};
    return this.http.get<any[]>(`${environment.apiUrl}/api/hrms/assets/history`, { params });
  }

  getMyPerformance(cycleName?: string): Observable<any> {
    const params: any = cycleName ? { cycleName } : {};
    return this.http.get<any>(`${environment.apiUrl}/api/hrms/performance/my`, { params });
  }

  savePerformanceGoal(payload: any): Observable<any> {
    return this.http.post<any>(`${environment.apiUrl}/api/hrms/performance/goals/save`, payload);
  }

  deletePerformanceGoal(id: number): Observable<any> {
    return this.http.delete<any>(`${environment.apiUrl}/api/hrms/performance/goals/${id}`);
  }

  submitSelfAppraisal(payload: any): Observable<any> {
    return this.http.post<any>(`${environment.apiUrl}/api/hrms/performance/self-review`, payload);
  }

  getAppraisalList(params?: { cycleName?: string; status?: string }): Observable<any> {
    const cleanParams: any = {};
    if (params?.cycleName) cleanParams.cycleName = params.cycleName;
    if (params?.status) cleanParams.status = params.status;
    return this.http.get<any>(`${environment.apiUrl}/api/hrms/performance/list`, { params: cleanParams });
  }

  initiateAppraisalCycle(payload: { userId: number; cycleName: string; reviewPeriod?: string }): Observable<any> {
    return this.http.post<any>(`${environment.apiUrl}/api/hrms/performance/initiate`, payload);
  }

  submitManagerReview(id: number, payload: any): Observable<any> {
    return this.http.post<any>(`${environment.apiUrl}/api/hrms/performance/manager-review/${id}`, payload);
  }

  finalizeAppraisal(id: number, payload: any): Observable<any> {
    return this.http.post<any>(`${environment.apiUrl}/api/hrms/performance/hr-finalize/${id}`, payload);
  }

  getMyNoticesFeed(params?: { noticeType?: string; search?: string }): Observable<any> {
    const cleanParams: any = {};
    if (params?.noticeType) cleanParams.noticeType = params.noticeType;
    if (params?.search) cleanParams.search = params.search;
    return this.http.get<any>(`${environment.apiUrl}/api/hrms/notices/feed`, { params: cleanParams });
  }

  acknowledgePolicy(id: number): Observable<any> {
    return this.http.post<any>(`${environment.apiUrl}/api/hrms/notices/acknowledge/${id}`, {});
  }

  getNoticeAttachment(id: number): Observable<any> {
    return this.http.get<any>(`${environment.apiUrl}/api/hrms/notices/file/${id}`);
  }

  getAdminNotices(): Observable<any[]> {
    return this.http.get<any[]>(`${environment.apiUrl}/api/hrms/notices/admin/list`);
  }

  getNoticeCompliance(id: number): Observable<any> {
    return this.http.get<any>(`${environment.apiUrl}/api/hrms/notices/admin/acknowledgements/${id}`);
  }

  saveNotice(payload: any): Observable<any> {
    return this.http.post<any>(`${environment.apiUrl}/api/hrms/notices/admin/save`, payload);
  }

  uploadNoticeAttachment(id: number, file: File): Observable<any> {
    const formData = new FormData();
    formData.append('file', file);
    return this.http.post<any>(`${environment.apiUrl}/api/hrms/notices/admin/upload/${id}`, formData);
  }

  deleteNotice(id: number): Observable<any> {
    return this.http.delete<any>(`${environment.apiUrl}/api/hrms/notices/admin/${id}`);
  }

  submitHelpdeskTicket(payload: {
    subject: string;
    description: string;
    category: string;
    priority: string;
  }): Observable<any> {
    return this.http.post<any>(`${environment.apiUrl}/api/hrms/helpdesk/submit`, payload);
  }

  getMyHelpdeskTickets(filters?: { status?: string; category?: string; search?: string }): Observable<any> {
    const cleanParams: any = {};
    if (filters?.status) cleanParams.status = filters.status;
    if (filters?.category) cleanParams.category = filters.category;
    if (filters?.search) cleanParams.search = filters.search;
    return this.http.get<any>(`${environment.apiUrl}/api/hrms/helpdesk/my`, { params: cleanParams });
  }

  getHelpdeskTicketThread(id: number): Observable<any> {
    return this.http.get<any>(`${environment.apiUrl}/api/hrms/helpdesk/${id}`);
  }

  addHelpdeskComment(id: number, payload: { message: string; internal?: boolean }): Observable<any> {
    return this.http.post<any>(`${environment.apiUrl}/api/hrms/helpdesk/${id}/comment`, payload);
  }

  closeHelpdeskTicket(id: number, payload: { rating?: number; comment?: string } = {}): Observable<any> {
    return this.http.post<any>(`${environment.apiUrl}/api/hrms/helpdesk/${id}/close`, payload);
  }

  reopenHelpdeskTicket(id: number, payload: { reason?: string } = {}): Observable<any> {
    return this.http.post<any>(`${environment.apiUrl}/api/hrms/helpdesk/${id}/reopen`, payload);
  }

  getAdminHelpdeskTickets(filters?: {
    status?: string;
    category?: string;
    priority?: string;
    search?: string;
  }): Observable<any> {
    const cleanParams: any = {};
    if (filters?.status) cleanParams.status = filters.status;
    if (filters?.category) cleanParams.category = filters.category;
    if (filters?.priority) cleanParams.priority = filters.priority;
    if (filters?.search) cleanParams.search = filters.search;
    return this.http.get<any>(`${environment.apiUrl}/api/hrms/helpdesk/admin/list`, { params: cleanParams });
  }

  updateAdminHelpdeskTicket(
    id: number,
    payload: {
      status?: string;
      priority?: string;
      assignedToUserId?: number | null;
      resolutionNote?: string;
    }
  ): Observable<any> {
    return this.http.post<any>(`${environment.apiUrl}/api/hrms/helpdesk/admin/${id}/update`, payload);
  }

  submitReimbursement(payload: {
    title: string;
    category: string;
    expenseDate: string;
    amount: number;
    currency?: string;
    merchantName?: string;
    description?: string;
  }): Observable<any> {
    return this.http.post<any>(`${environment.apiUrl}/api/hrms/reimbursements/submit`, payload);
  }

  uploadReimbursementReceipt(id: number, file: File): Observable<any> {
    const formData = new FormData();
    formData.append('file', file);
    return this.http.post<any>(`${environment.apiUrl}/api/hrms/reimbursements/receipt/${id}`, formData);
  }

  getReimbursementReceipt(id: number): Observable<any> {
    return this.http.get<any>(`${environment.apiUrl}/api/hrms/reimbursements/receipt/${id}`);
  }

  getMyReimbursements(filters?: { status?: string; category?: string; search?: string }): Observable<any> {
    const cleanParams: any = {};
    if (filters?.status) cleanParams.status = filters.status;
    if (filters?.category) cleanParams.category = filters.category;
    if (filters?.search) cleanParams.search = filters.search;
    return this.http.get<any>(`${environment.apiUrl}/api/hrms/reimbursements/my`, { params: cleanParams });
  }

  cancelReimbursement(id: number): Observable<any> {
    return this.http.post<any>(`${environment.apiUrl}/api/hrms/reimbursements/cancel/${id}`, {});
  }

  getAdminReimbursements(filters?: { status?: string; category?: string; search?: string }): Observable<any> {
    const cleanParams: any = {};
    if (filters?.status) cleanParams.status = filters.status;
    if (filters?.category) cleanParams.category = filters.category;
    if (filters?.search) cleanParams.search = filters.search;
    return this.http.get<any>(`${environment.apiUrl}/api/hrms/reimbursements/admin/list`, { params: cleanParams });
  }

  reviewReimbursement(id: number, payload: { action: string; remark?: string }): Observable<any> {
    return this.http.post<any>(`${environment.apiUrl}/api/hrms/reimbursements/admin/review/${id}`, payload);
  }

  markReimbursementPaid(id: number, payload: { paymentReference?: string; remark?: string }): Observable<any> {
    return this.http.post<any>(`${environment.apiUrl}/api/hrms/reimbursements/admin/pay/${id}`, payload);
  }

  getMyOnboarding(): Observable<any> {
    return this.http.get<any>(`${environment.apiUrl}/api/hrms/onboarding/my`);
  }

  completeMyOnboardingTask(taskId: number, completionNote?: string): Observable<any> {
    return this.http.post<any>(`${environment.apiUrl}/api/hrms/onboarding/my/task/${taskId}/complete`, {
      completionNote: completionNote || '',
    });
  }

  getAdminOnboardings(filters?: {
    onboardingStatus?: string;
    probationStatus?: string;
    search?: string;
  }): Observable<any> {
    const cleanParams: any = {};
    if (filters?.onboardingStatus) cleanParams.onboardingStatus = filters.onboardingStatus;
    if (filters?.probationStatus) cleanParams.probationStatus = filters.probationStatus;
    if (filters?.search) cleanParams.search = filters.search;
    return this.http.get<any>(`${environment.apiUrl}/api/hrms/onboarding/admin/list`, { params: cleanParams });
  }

  initiateOnboarding(payload: {
    userId: number;
    joiningDate?: string;
    probationMonths?: number;
    buddyUserId?: number | null;
    useDefaultTemplate?: boolean;
  }): Observable<any> {
    return this.http.post<any>(`${environment.apiUrl}/api/hrms/onboarding/admin/initiate`, payload);
  }

  getAdminOnboardingDetail(onboardingId: number): Observable<any> {
    return this.http.get<any>(`${environment.apiUrl}/api/hrms/onboarding/admin/${onboardingId}/tasks`);
  }

  addOnboardingTask(
    onboardingId: number,
    payload: {
      title: string;
      category?: string;
      ownerType?: string;
      dueDate?: string;
      description?: string;
      mandatory?: boolean;
    }
  ): Observable<any> {
    return this.http.post<any>(`${environment.apiUrl}/api/hrms/onboarding/admin/${onboardingId}/tasks/add`, payload);
  }

  updateOnboardingTaskStatus(taskId: number, payload: { status: string; completionNote?: string }): Observable<any> {
    return this.http.post<any>(`${environment.apiUrl}/api/hrms/onboarding/admin/tasks/${taskId}/status`, payload);
  }

  updateProbationDecision(
    onboardingId: number,
    payload: { probationStatus: string; reviewNote?: string; extendMonths?: number }
  ): Observable<any> {
    return this.http.post<any>(`${environment.apiUrl}/api/hrms/onboarding/admin/${onboardingId}/probation`, payload);
  }

  getMyTaxDeclaration(financialYear = '2026-27'): Observable<any> {
    return this.http.get<any>(`${environment.apiUrl}/api/hrms/tax-declarations/my`, {
      params: { financialYear },
    });
  }

  saveTaxDeclaration(payload: {
    financialYear: string;
    taxRegime: string;
    panNumber?: string;
    submitNow: boolean;
    items: any[];
  }): Observable<any> {
    return this.http.post<any>(`${environment.apiUrl}/api/hrms/tax-declarations/save`, payload);
  }

  uploadTaxItemProof(itemId: number, file: File): Observable<any> {
    const formData = new FormData();
    formData.append('file', file);
    return this.http.post<any>(`${environment.apiUrl}/api/hrms/tax-declarations/item/${itemId}/proof`, formData);
  }

  getTaxItemProof(itemId: number): Observable<any> {
    return this.http.get<any>(`${environment.apiUrl}/api/hrms/tax-declarations/item/${itemId}/proof`);
  }

  getAdminTaxDeclarations(filters?: {
    financialYear?: string;
    status?: string;
    taxRegime?: string;
    search?: string;
  }): Observable<any> {
    const cleanParams: any = {};
    if (filters?.financialYear) cleanParams.financialYear = filters.financialYear;
    if (filters?.status) cleanParams.status = filters.status;
    if (filters?.taxRegime) cleanParams.taxRegime = filters.taxRegime;
    if (filters?.search) cleanParams.search = filters.search;
    return this.http.get<any>(`${environment.apiUrl}/api/hrms/tax-declarations/admin/list`, { params: cleanParams });
  }

  getAdminTaxDeclarationDetail(id: number): Observable<any> {
    return this.http.get<any>(`${environment.apiUrl}/api/hrms/tax-declarations/admin/${id}`);
  }

  verifyTaxDeclaration(
    id: number,
    payload: { action: string; reviewRemark?: string; itemDecisions: any[] }
  ): Observable<any> {
    return this.http.post<any>(`${environment.apiUrl}/api/hrms/tax-declarations/admin/${id}/verify`, payload);
  }

  getMyLearning(): Observable<any> {
    return this.http.get<any>(`${environment.apiUrl}/api/hrms/learning/my`);
  }

  enrollInCourse(courseId: number): Observable<any> {
    return this.http.post<any>(`${environment.apiUrl}/api/hrms/learning/enroll/${courseId}`, {});
  }

  updateCourseProgress(
    enrollmentId: number,
    payload: { progressPercent: number; status?: string; scorePercent?: number; completionNote?: string }
  ): Observable<any> {
    return this.http.post<any>(`${environment.apiUrl}/api/hrms/learning/enrollment/${enrollmentId}/progress`, payload);
  }

  submitCertification(payload: {
    certificationName: string;
    issuingAuthority: string;
    credentialId?: string;
    issuedDate?: string;
    expiryDate?: string;
  }): Observable<any> {
    return this.http.post<any>(`${environment.apiUrl}/api/hrms/learning/certifications/submit`, payload);
  }

  uploadCertificationProof(id: number, file: File): Observable<any> {
    const formData = new FormData();
    formData.append('file', file);
    return this.http.post<any>(`${environment.apiUrl}/api/hrms/learning/certifications/${id}/proof`, formData);
  }

  getCertificationProof(id: number): Observable<any> {
    return this.http.get<any>(`${environment.apiUrl}/api/hrms/learning/certifications/${id}/proof`);
  }

  getAdminLearningOverview(filters?: { category?: string; courseType?: string; search?: string }): Observable<any> {
    const cleanParams: any = {};
    if (filters?.category) cleanParams.category = filters.category;
    if (filters?.courseType) cleanParams.courseType = filters.courseType;
    if (filters?.search) cleanParams.search = filters.search;
    return this.http.get<any>(`${environment.apiUrl}/api/hrms/learning/admin/overview`, { params: cleanParams });
  }

  saveAdminCourse(payload: any): Observable<any> {
    return this.http.post<any>(`${environment.apiUrl}/api/hrms/learning/admin/courses/save`, payload);
  }

  assignAdminCourse(courseId: number, payload: { userIds?: number[]; assignAll?: boolean }): Observable<any> {
    return this.http.post<any>(`${environment.apiUrl}/api/hrms/learning/admin/courses/${courseId}/assign`, payload);
  }

  verifyAdminCertification(id: number, payload: { action: string; hrRemark?: string }): Observable<any> {
    return this.http.post<any>(`${environment.apiUrl}/api/hrms/learning/admin/certifications/${id}/verify`, payload);
  }

  deleteAdminCourse(courseId: number): Observable<any> {
    return this.http.delete<any>(`${environment.apiUrl}/api/hrms/learning/admin/courses/${courseId}`);
  }
}
