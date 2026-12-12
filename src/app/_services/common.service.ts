import { HttpClient, HttpParams } from '@angular/common/http';
import { Injectable } from '@angular/core';
import { Router } from '@angular/router';
import { ConfirmationModel } from 'app/_shared/models/confirmation-model';
import { buildHttpParams } from 'app/_shared/utils/com-function-utils';
import { environment } from 'environments/environment';
import moment from 'moment';
import { BehaviorSubject, Observable, of, tap } from 'rxjs';
import Swal from 'sweetalert2';
import { ALERT_MESSAGES } from './commons/common-static';
import { DocPreviewComponent } from 'app/_shared/components/doc-preview/doc-preview.component';
import { MatDialog } from '@angular/material/dialog';
import { FileUploadDialogComponent } from 'app/COMMON/dialog/file-upload-dialog/file-upload-dialog.component';

@Injectable({
  providedIn: 'root',
})
export class CommonService {
  constructor(private http: HttpClient, private router: Router, private dialog: MatDialog) { }

  private loaderSubject = new BehaviorSubject<boolean>(false);
  loaderState$ = this.loaderSubject.asObservable();

  isNavigatingFromPatientDetails: boolean = false;

  patientListDateRange: {
    rangeKey: string;
    fromDate: Date | null;
    toDate: Date | null;
  } = {
    rangeKey: 'TODAY',
    fromDate: null,
    toDate: null
  };


  /** Add empty document object */
  createEmptyDocument(data: any): any {
    return {
      id: null,
      fileName: '',
      filePath: null,
      documentType: '',
      serviceName: '',
      isDefault: false,
      userId: data.userId,
      patientId: data.patientId,
      activeFlag: 'Y'
    };
  }

  /** Upload document */
  uploadDocument(
    documents: any[],
    currentDoc: any,
    folderName: string = 'ITP_Document'
  ): Observable<any> {

    const dialogRef = this.dialog.open(FileUploadDialogComponent, {
      width: '450px',
      height: '250px',
      disableClose: true,
      data: { folderName }
    });

    return new Observable(observer => {
      dialogRef.afterClosed().subscribe(res => {
        if (res) {
          const updatedDocs = documents.map(d =>
            d === currentDoc
              ? { ...d, fileName: res.fileName, filePath: res.filePath }
              : d
          );

          observer.next(updatedDocs);
        } else {
          observer.next(documents);
        }
        observer.complete();
      });
    });
  }

  /** Preview document */
  previewDocument(filePath: string) {
    this.getDocPreview(filePath).subscribe((resp: any) => {

      const byteCharacters = atob(resp.uri);
      const byteNumbers = new Array(byteCharacters.length);

      for (let i = 0; i < byteCharacters.length; i++) {
        byteNumbers[i] = byteCharacters.charCodeAt(i);
      }

      const byteArray = new Uint8Array(byteNumbers);
      const blob = new Blob([byteArray], { type: resp.mimeType });
      const blobUrl = URL.createObjectURL(blob);

      this.dialog.open(DocPreviewComponent, {
        width: '90vw',
        height: '90vh',
        maxWidth: '90vw',
        maxHeight: '90vh',
        panelClass: 'custom-dialog-container',
        data: {
          imgUrl: blobUrl,
          docName: resp.fileName
        }
      });
    });
  }

  /** Delete document */
  deleteDocument(documents: any[], index: number): any[] {
    documents.splice(index, 1);
    return documents;
  }




  startLoader() {
    this.loaderSubject.next(true);
  }

  stopLoader() {
    this.loaderSubject.next(false);
  }

  uploadFile(formData: any) {
    return this.http.post(`${environment.apiUrl}/api/file/upload`, formData, {
      reportProgress: true,
      observe: 'events'
    });
  }


  downloadFileForSample(filePath: string) {
    const params = new HttpParams().set('filePath', filePath);

    this.http.get(environment.apiUrl + '/api/file/download', {
      params,
      responseType: 'blob' // important to get binary data
    }).subscribe({
      next: (blob: Blob) => {
        // Create a temporary URL for the blob
        const url = window.URL.createObjectURL(blob);
        const a = document.createElement('a');
        a.href = url;

        // Extract file name from path
        const fileName = filePath.split('/').pop() || 'downloaded_file';
        a.download = fileName;

        // Trigger download
        document.body.appendChild(a);
        a.click();
        document.body.removeChild(a);

        // Clean up
        window.URL.revokeObjectURL(url);
      },
      error: (err) => {
        console.error('File download failed', err);
      }
    });
  }
  // Method to get all patients
  // getAllPatient(event: any) {
  //   return this.http.post(environment.apiUrl+`/api/patient/getAll`, event);
  // }

  // Method to get all patients
  getAllPatient(event: any): Observable<any> {
    const params: any = { ...event };

    if (params.selectedOrganizationId === undefined || params.selectedOrganizationId === null || params.selectedOrganizationId === '') {
      const currentUser = this.getLocalStorageData();
      const orgId = currentUser?.organizationId ?? currentUser?.organizations?.[0]?.id;
      if (orgId !== null && orgId !== undefined && orgId !== '') {
        params.selectedOrganizationId = orgId;
      }
    }

    if (params.selectedBranchId === undefined || params.selectedBranchId === null || params.selectedBranchId === '') {
      const currentUser = this.getLocalStorageData();
      const branchId = currentUser?.branchId ?? currentUser?.branches?.[0]?.id;
      if (branchId !== null && branchId !== undefined && branchId !== '' && branchId !== 0) {
        params.selectedBranchId = branchId;
      }
    }

    if (params.selectedBranchId === null || params.selectedBranchId === undefined || params.selectedBranchId === '' || params.selectedBranchId === 0) {
      delete params.selectedBranchId;
    }

    return this.http.post(environment.apiUrl + '/api/patient/getAll', {}, { params: buildHttpParams(params) });
  }

  getMyPatients(event: any): Observable<any> {
    const params: any = { ...event };

    // Both organization and branch must be selected; if branch is not selected, do not search
    if (!params.selectedOrganizationId || !params.selectedBranchId) {
      return of({ content: [], totalElements: 0, totalPages: 0, last: true, first: true });
    }

    return this.http.post(environment.apiUrl + '/api/patient/getMyPatients', {}, { params: buildHttpParams(params) });
  }

  getPatientsByDocIdOrgId(docId: any, orgId: any) {
    return this.http.post(environment.apiUrl + `/api/patient/patientsByDoctorOrg?doctorId=${docId}&organizationId=${orgId}`, {})
  }

  getPatientTestByPatientIdDocIdOrgId(patientId: any, docId: any, orgId: any) {
    return this.http.post(environment.apiUrl + `/api/patient/patientTests?doctorId=${docId}&organizationId=${orgId}&patientId=${patientId}`, {})
  }

  getAllDistrict(event: any): Observable<any> {
    return this.http.post(environment.apiUrl + '/api/mstDistrict/getAll', {}, { params: buildHttpParams(event) });
  }
  getPatientAllDetails(event: any, data: any): Observable<any> {
    //  { params:buildHttpParams(event) }
    return this.http.post(environment.apiUrl + '/api/container/getAll', data,);
  }

  saveTestOrProfile(data: any): Observable<any> {
    return this.http.post(environment.apiUrl + '/api/container/saveProfileOrTest', data).pipe(
      tap((resp: any) => {
        if (resp && resp['status'] == 'SUCCESS' && data?.patientId) {
          try {
            const currentRecent = JSON.parse(localStorage.getItem('spandan_recent_active_patients') || '[]');
            const nowIso = new Date().toISOString();
            const pId = Number(data.patientId);
            const billId = resp.paymentDetailsId || resp.billId || resp.id || (Array.isArray(resp.data) ? resp.data[0] : resp.data) || null;
            const updatedRecent = currentRecent.filter((item: any) => Number(item.id) !== pId);
            updatedRecent.unshift({ id: pId, timestamp: nowIso, billId: billId });
            localStorage.setItem('spandan_recent_active_patients', JSON.stringify(updatedRecent.slice(0, 50)));
          } catch (e) {
            console.error('Error tracking recent patient in CommonService', e);
          }
        }
      })
    );
  }

  // Method to get by id patients
  getByIdPatient(id: any) {
    return this.http.get(environment.apiUrl + `/api/patient/getById?id=${id}`);
  }
  getAllTest(event: any) {
    return this.http.get(environment.apiUrl + `/api/mstBranchTest/getAll`, {});
    // return this.http.post(environment.apiUrl+`/api/mstTest/getAll`, {}, { params:buildHttpParams(event) });
  }
  getBranchAlldoctor(event: any) {
    return this.http.post(environment.apiUrl + `/api/doctor/getAll`, {}, { params: buildHttpParams(event) });
  }
  // Method to Save patients
  savePatient(body: any) {
    return this.http.post(environment.apiUrl + `/api/patient/save`, body);
  }

  previewTestCancellation(containerProfileTestId: any) {
    return this.http.post(environment.apiUrl + `/api/billing/test-cancellation/preview`, { containerProfileTestId });
  }

  confirmTestCancellation(payload: any) {
    return this.http.post(environment.apiUrl + `/api/billing/test-cancellation/confirm`, payload);
  }

  getTestCancellationHistory(containerId?: any, patientId?: any): Observable<any> {
    let url = environment.apiUrl + `/api/billing/test-cancellation/history?`;
    if (containerId) url += `containerId=${containerId}&`;
    if (patientId) url += `patientId=${patientId}&`;
    return this.http.get(url);
  }

  // Mediclaim / Insurance Custom Bill APIs
  getPastCustomBills(patientId: any): Observable<any> {
    return this.http.get(environment.apiUrl + `/api/custom-bill/patient/${patientId}/past-bills`);
  }

  getCustomBillById(id: any): Observable<any> {
    return this.http.get(environment.apiUrl + `/api/custom-bill/${id}`);
  }

  getInitialCustomBill(patientId: any, containerId?: any): Observable<any> {
    let url = environment.apiUrl + `/api/custom-bill/initial?patientId=${patientId}`;
    if (containerId) {
      url += `&containerId=${containerId}`;
    }
    return this.http.get(url);
  }

  saveCustomBill(payload: any): Observable<any> {
    return this.http.post(environment.apiUrl + `/api/custom-bill/save`, payload);
  }

  deleteCustomBill(id: any): Observable<any> {
    return this.http.delete(environment.apiUrl + `/api/custom-bill/${id}`);
  }

  getCustomBillReceiptHtmlUrl(id: any): string {
    return environment.apiUrl + `/api/custom-bill/receipt-html/${id}`;
  }

  getCustomBillReceiptReport(customBillId: any, isLetterHead: boolean = true, format: string = 'pdf'): Observable<any> {
    const url = `${environment.apiUrl}/api/reports/customBillReceiptReport?customBillId=${customBillId}&format=${format}&isLetterHead=${isLetterHead}`;
    return this.http.get(url);
  }

  /**
   * Method to show a SweetAlert2 confirmation dialog
   * @returns Promise<boolean>
   */
  passParameter(confirmationModel: ConfirmationModel): Promise<boolean> {
    const swalWithBootstrapButtons = Swal.mixin({
      customClass: {
        confirmButton: 'btn btn-success mx-2',
        cancelButton: 'btn btn-danger mx-2',
      },
      buttonsStyling: false,
    });

    return swalWithBootstrapButtons
      .fire({
        title: confirmationModel.title,
        text: confirmationModel.text,
        icon: confirmationModel.icon,
        showCancelButton: confirmationModel.showCancelButton,
        confirmButtonText: confirmationModel.confirmButtonText,
        cancelButtonText: confirmationModel.cancelButtonText,
        reverseButtons: true,
      })
      .then((result) => {
        return result.isConfirmed ? true : false;
      });
  }

  getMyDateFormate(date: any): any {
    return date
      ? moment(date).add(1, 'day').format('YYYY-MM-DD')
      : null;
  }

  getLocalStorageData(): any {
    return (() => { try { return JSON.parse(localStorage.getItem('currentUser') || 'null'); } catch { return null; } })();
  }


  goBack(action: any): void {
    if (action == 'YES') {
      this.passParameter(ALERT_MESSAGES.GO_BACK_CONFIRM).then((confirmed) => {
        if (confirmed) {
          history.back();
        } else {
        }
      });
    } else if (action == 'NO') {
      history.back();
    }

  }

  uploadAllTypeOfFileWT(formData: any) {
    return this.http.post(`${environment.apiUrl}/api/file/upload`, formData);
  }
  getDocPreview(filePath: any): any {
    return this.http.get<string>(
      `${environment.apiUrl}/api/file/previewNew?filePath=${filePath}`
    );
  }




  /** ✅ Format date safely (no timezone -1 issue) */
  format(date: Date | null): string | null {
    return date ? moment(date).format('YYYY-MM-DD') : null;
  }

  /** ✅ Calculate from/to date by range */
  getRange(range: string): { fromDate: Date | null; toDate: Date | null } {
    const today = new Date();

    switch (range) {
      case 'TODAY':
        return {
          fromDate: new Date(today.getFullYear(), today.getMonth(), today.getDate(), 0, 0, 0),
          toDate: new Date(today.getFullYear(), today.getMonth(), today.getDate(), 23, 59, 59)
        };

      case 'YESTERDAY': {
        const yFrom = new Date(today.getFullYear(), today.getMonth(), today.getDate() - 1, 0, 0, 0);
        const yTo = new Date(today.getFullYear(), today.getMonth(), today.getDate() - 1, 23, 59, 59);
        return { fromDate: yFrom, toDate: yTo };
      }

      case 'LAST_7_DAYS': {
        const from = new Date(today.getFullYear(), today.getMonth(), today.getDate() - 6, 0, 0, 0);
        const to = new Date(today.getFullYear(), today.getMonth(), today.getDate(), 23, 59, 59);
        return { fromDate: from, toDate: to };
      }

      case 'LAST_15_DAYS': {
        const from = new Date(today.getFullYear(), today.getMonth(), today.getDate() - 14, 0, 0, 0);
        const to = new Date(today.getFullYear(), today.getMonth(), today.getDate(), 23, 59, 59);
        return { fromDate: from, toDate: to };
      }

      case 'THIS_MONTH': {
        const from = new Date(today.getFullYear(), today.getMonth(), 1, 0, 0, 0);
        const to = new Date(today.getFullYear(), today.getMonth(), today.getDate(), 23, 59, 59);
        return { fromDate: from, toDate: to };
      }

      case 'LAST_MONTH': {
        const from = new Date(today.getFullYear(), today.getMonth() - 1, 1, 0, 0, 0);
        const to = new Date(today.getFullYear(), today.getMonth(), 0, 23, 59, 59);
        return { fromDate: from, toDate: to };
      }

      case 'LAST_30_DAYS': {
        const from = new Date(today.getFullYear(), today.getMonth(), today.getDate() - 29, 0, 0, 0);
        const to = new Date(today.getFullYear(), today.getMonth(), today.getDate(), 23, 59, 59);
        return { fromDate: from, toDate: to };
      }

      default:
        return { fromDate: null, toDate: null };
    }
  }

  /** ✅ Validation: toDate >= fromDate */
  isValid(from: Date | null, to: Date | null): boolean {
    if (!from || !to) return false;
    return new Date(to) >= new Date(from);
  }

  /** ✅ Should API be called? */
  canFetch(dateRange: string, from: any, to: any): boolean {
    return dateRange !== 'CUSTOM' || (from && to);
  }

  /** ✅ Labels for UI */
  getLabels() {
    const today = new Date();

    const format = (d: Date) =>
      d.toLocaleDateString('en-GB', { day: '2-digit', month: 'short' });

    const yesterday = new Date(today);
    yesterday.setDate(today.getDate() - 1);

    const last7 = new Date(today);
    last7.setDate(today.getDate() - 6);

    const last15 = new Date(today);
    last15.setDate(today.getDate() - 14);

    const last30 = new Date(today);
    last30.setDate(today.getDate() - 29);

    return {
      today: format(today),
      yesterday: format(yesterday),
      last7Days: `${format(last7)} to ${format(today)}`,
      last15Days: `${format(last15)} to ${format(today)}`,
      last30Days: `${format(last30)} to ${format(today)}`
    };
  }

  getRangeLabel(value: string | null): string {
    return ({
      TODAY: 'Today',
      YESTERDAY: 'Yesterday',
      LAST_7_DAYS: 'Last 7 Days',
      LAST_15_DAYS: 'Last 15 Days',
      THIS_MONTH: 'This Month',
      LAST_MONTH: 'Last Month',
      LAST_30_DAYS: 'Last 30 Days',
      CUSTOM: 'Custom Range'
    } as any)[value!] ?? 'Select Date Range';
  }



  /**
     * Main handler
     * xlsx → download
     * pdf  → open in new tab
     */
  handleBase64File(
    base64Data: string,
    fileName: string,
    format: 'xlsx' | 'pdf'
  ) {
    if (!base64Data) return;

    if (format === 'xlsx') {
      this.downloadFile(base64Data, fileName);
    }

    if (format === 'pdf') {
      this.openPdf(base64Data);
    }
  }

  /** Direct download (Excel, CSV, etc.) */
  private downloadFile(base64Data: string, fileName: string) {
    const link = document.createElement('a');
    link.href = base64Data;
    link.download = fileName;
    document.body.appendChild(link);
    link.click();
    document.body.removeChild(link);
  }

  /** Open PDF in new tab */
  private openPdf(base64Data: string) {
    const blob = this.base64ToBlob(base64Data, 'application/pdf');
    const blobUrl = URL.createObjectURL(blob);
    window.open(blobUrl, '_blank');
  }

  /** Base64 → Blob */
  private base64ToBlob(base64Data: string, contentType: string): Blob {
    // Handle both cases: with data prefix (data:application/pdf;base64,...) or without
    const base64 = base64Data.includes(',') ? base64Data.split(',')[1] : base64Data;
    const byteCharacters = atob(base64);
    const byteNumbers = new Array(byteCharacters.length);

    for (let i = 0; i < byteCharacters.length; i++) {
      byteNumbers[i] = byteCharacters.charCodeAt(i);
    }

    return new Blob([new Uint8Array(byteNumbers)], { type: contentType });
  }


}
