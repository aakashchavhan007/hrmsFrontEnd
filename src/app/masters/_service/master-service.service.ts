import { HttpClient, HttpParams } from '@angular/common/http';
import { Injectable } from '@angular/core';
import { buildHttpParams } from 'app/_shared/utils/com-function-utils';
import { environment } from 'environments/environment';
import { Observable, of, Subject, catchError, map } from 'rxjs';
import Swal from 'sweetalert2';

@Injectable({
  providedIn: 'root'
})
export class MasterServiceService {

  constructor(private httpClient: HttpClient) { }

  private permissionUpdatedSource = new Subject<void>();
  permissionUpdated$ = this.permissionUpdatedSource.asObservable();

  notifyPermissionUpdated() {
    this.permissionUpdatedSource.next();
  }

  showSuccess(message: string) {
    return Swal.fire({
      icon: 'success',
      title: 'Success',
      text: message,
      timer: 2000,
      showConfirmButton: false
    });
  }

  showError(message: string) {
    return Swal.fire({
      icon: 'error',
      title: 'Error',
      text: message
    });
  }

  showConfirmation(title: string, text: string, confirmButtonText: string = 'Confirm') {
    return Swal.fire({
      title: title,
      text: text,
      icon: 'question',
      showCancelButton: true,
      confirmButtonColor: '#3085d6',
      cancelButtonColor: '#d33',
      confirmButtonText: confirmButtonText
    });
  }

  getAllDistrict(event: any): Observable<any> {
    return this.httpClient.post(environment.apiUrl + '/api/mstDistrict/getAll', {}, { params: buildHttpParams(event) });
  }
  getAllTaluka(event: any): Observable<any> {
    return this.httpClient.post(environment.apiUrl + '/api/mstTaluka/getAll', {}, { params: buildHttpParams(event) });
  }
  getAllPendingPayment(patientId: any) {
    return this.httpClient.get(environment.apiUrl + '/api/trascation/payment/summary?patientId=' + patientId);

  }
  getStaffList(event: any) {
    const currentUserStr = localStorage.getItem('currentUser');
    const currentUser = currentUserStr ? JSON.parse(currentUserStr) : null;
    const roles = Array.isArray(currentUser?.roles) ? currentUser.roles : [currentUser?.role || currentUser?.userType || ''];
    const isAdmin = roles.some((r: any) => ['ADMIN', 'SUP-ADMIN', 'SUPERADMIN', 'SUPER_ADMIN'].includes(String(r).toUpperCase()));

    const params: any = { ...event };
    if (currentUser?.organizationId && params.organizationId === undefined) {
      params.organizationId = currentUser.organizationId;
    }
    if (!isAdmin && currentUser?.branchId && params.branchId === undefined) {
      params.branchId = currentUser.branchId;
    }

    return this.httpClient.post<any[]>(environment.apiUrl + '/api/staff/getAll', {}, { params: buildHttpParams(params) });
  }

  getStaffListMaster(event: any) {
    const currentUserStr = localStorage.getItem('currentUser');
    const currentUser = currentUserStr ? JSON.parse(currentUserStr) : null;
    const roles = Array.isArray(currentUser?.roles) ? currentUser.roles : [currentUser?.role || currentUser?.userType || ''];
    const isAdmin = roles.some((r: any) => ['ADMIN', 'SUP-ADMIN', 'SUPERADMIN', 'SUPER_ADMIN'].includes(String(r).toUpperCase()));

    const params: any = { ...event };
    if (currentUser?.organizationId && params.organizationId === undefined) {
      params.organizationId = currentUser.organizationId;
    }
    if (!isAdmin && currentUser?.branchId && params.branchId === undefined) {
      params.branchId = currentUser.branchId;
    }

    return this.httpClient.post<any[]>(environment.apiUrl + '/api/staff/getAll1', {}, { params: buildHttpParams(params) });
  }

  cleanDoctorItems(list: any[]): any[] {
    if (!list || !Array.isArray(list)) return [];
    return list.map((doc: any) => {
      let rawName = (doc.doctorName || `${doc.firstName || ''} ${doc.lastName || ''}`).trim();
      // Remove literal "null" and "undefined" words
      rawName = rawName.replace(/\bnull\b/gi, '').replace(/\bundefined\b/gi, '').replace(/\s+/g, ' ').trim();

      const fn = (doc.firstName || '').toString().trim().toUpperCase();
      const rawUpper = rawName.toUpperCase();
      const withoutDr = rawUpper.replace(/^DR\.?\s+/i, '').replace(/\bNULL\b/gi, '').trim();

      const isSelf = withoutDr === 'SELF' || rawUpper === 'SELF' || fn === 'SELF' || withoutDr.startsWith('SELF');

      if (isSelf) {
        return {
          ...doc,
          doctorName: 'SELF',
          isSelf: true,
          doctorType: null // Remove External / Internal badge for SELF
        };
      }

      return {
        ...doc,
        doctorName: rawName,
        isSelf: false
      };
    });
  }

  getDoctorList(event: any) {
    // This method should return an observable of the staff list
    // Replace with actual HTTP call to fetch staff list
    return this.httpClient.post<any[]>(environment.apiUrl + '/api/doctor/getAll', {}, { params: buildHttpParams(event) }).pipe(
      map((res: any) => {
        if (res && res['content'] && Array.isArray(res['content'])) {
          res['content'] = this.cleanDoctorItems(res['content']);
        } else if (Array.isArray(res)) {
          res = this.cleanDoctorItems(res);
        }
        return res;
      })
    );
  }

  getAllDoctorsIdName(searchParam?: string, sortDir: string = 'asc'): Observable<any[]> {
    let params: any = {};
    if (searchParam) {
      params['searchParam'] = searchParam;
    }
    if (sortDir) {
      params['sortDir'] = sortDir;
    }
    return this.httpClient.post<any[]>(environment.apiUrl + '/api/doctor/getAllDoctorsIdName', {}, { params: buildHttpParams(params) }).pipe(
      map((res: any) => {
        if (Array.isArray(res)) {
          return this.cleanDoctorItems(res);
        } else if (res && Array.isArray(res['content'])) {
          return this.cleanDoctorItems(res['content']);
        }
        return res || [];
      })
    );
  }

  getStaffById(id: any) {
    // This method should return an observable of the staff list
    // Replace with actual HTTP call to fetch staff list
    return this.httpClient.get<any[]>(environment.apiUrl + `/api/staff/getById?id=${id}`, {});

  }

  getSuperAdminById(id: any) {
    return this.httpClient.get<any[]>(environment.apiUrl + `/api/superadmin/getById?id=${id}`, {});

  }
  getByVendorId(id: any) {
    return this.httpClient.get<any[]>(environment.apiUrl + `/api/vendor/getById?id=${id}`, {});

  }
  getByDoctorId(id: any) {
    return this.httpClient.get<any[]>(environment.apiUrl + `/api/doctor/getById?id=${id}`, {});

  }

  getBranchHeadById(id: any) {
    return this.httpClient.get<any[]>(environment.apiUrl + `/api/branchHead/getById?id=${id}`, {});

  }

  getAdminById(id: any) {
    return this.httpClient.get<any[]>(environment.apiUrl + `/api/admin/getById?id=${id}`, {});

  }


  saveMOdule(moduleData: any) {
    return this.httpClient.post<any>(environment.apiUrl + '/api/MstModule/save', moduleData);
  }

  // getAllModuole() {
  //   return this.httpClient.post<any>(environment.apiUrl + '/api/MstModule/getAll', null);

  // }
  getAllModule(event: any) {
    // This method should return an observable of the staff list
    // Replace with actual HTTP call to fetch staff list
    return this.httpClient.post<any[]>(environment.apiUrl + '/api/MstModule/getAll', {}, { params: buildHttpParams(event) });

  }

  getPatientsByMobile(mobileNo: string, branchId: any, organizationId: any): Observable<any> {
    return this.httpClient.get<any>(`${environment.apiUrl}/api/patient/list?mobileNo=${mobileNo}&branchId=${branchId}&organizationId=${organizationId}`);
  }


  SendOtpToUser(userData: any) {
    return this.httpClient.post<any>(environment.apiUrl + '/auth/sendOtpNewRegistration', userData);
  }
  verifyOtp(userData: any) {
    return this.httpClient.post<any>(environment.apiUrl + '/auth/verifyOtpNewRegistration', userData);
  }

  saveStaff(staffData: any) {
    return this.httpClient.post<any>(environment.apiUrl + '/api/staff/save', staffData);
  }

  saveBranch(branchData: any) {
    return this.httpClient.post<any>(environment.apiUrl + '/api/branch/save', branchData);
  }
  saveTrnExpense(expenseData: any) {
    return this.httpClient.post<any>(environment.apiUrl + '/api/trnExpense/save', expenseData);
  }

  saveDistrict(districtData: any) {
    return this.httpClient.post<any>(environment.apiUrl + '/api/mstDistrict/save', districtData);
  }

  saveTaluka(talukaData: any) {
    return this.httpClient.post<any>(environment.apiUrl + '/api/mstTaluka/save', talukaData);
  }

  getAllActiveState() {
    return this.httpClient.post<any[]>(
      `${environment.apiUrl}/api/mstState/getAll`,
      {},
      { params: { dropdown: true } }
    );
  }
  getAllActiveDistrict() {
    return this.httpClient.post<any[]>(
      `${environment.apiUrl}/api/mstDistrict/getAll`,
      {},
      { params: { dropdown: true } }
    );
  }
  getAllActiveTaluka() {
    return this.httpClient.post<any[]>(
      `${environment.apiUrl}/api/mstTaluka/getAll`,
      {},
      { params: { dropdown: true } }
    );
  }

  getAllBranch(event: any): Observable<any> {
    return this.httpClient.post(environment.apiUrl + '/api/branch/getAll', {}, { params: buildHttpParams(event) });
  }
  getAllBranchByOrgnizationn(organizationId: any): Observable<any> {
    return this.httpClient.get(environment.apiUrl + `/api/transaction/dashboard/branchList?organizationId=${organizationId}`, {});
  }

  getAllDoctor(data: any): Observable<any> {
    return this.httpClient.get(environment.apiUrl + `/api/master/doctorCommission/getDoctorsByOrganization?organizationId=${data.organizationId}&dropDown=true&searchParam=${data.searchParam}&sortBy=id&sortDir=asc`, {}).pipe(
      map((res: any) => {
        if (Array.isArray(res)) {
          return this.cleanDoctorItems(res);
        } else if (res && res['content'] && Array.isArray(res['content'])) {
          res['content'] = this.cleanDoctorItems(res['content']);
        }
        return res;
      })
    );
  }

  getAllPaymentMode(data: any): Observable<any> {
    return this.httpClient.post(environment.apiUrl + `/api/master/paymentMode/getAll`, {});
  }


  orgBranchDashboardSummary(data: any): Observable<any> {
    return this.httpClient.get(environment.apiUrl + `/api/transaction/dashboard/branchDashboardSummary?orgnizationId=${data.orgnizationId}&branchId=${data.branchId}&fromDate=${data.fromDate}&toDate=${data.toDate}`, {});
  }

  orgBranchWisePatientCount(data: any): Observable<any> {
    return this.httpClient.get(environment.apiUrl + `/api/transaction/dashboard/branchWisePatientCount?orgnizationId=${data.orgnizationId}&branchId=${data.branchId}&fromDate=${data.fromDate}&toDate=${data.toDate}`, {});
  }

  orgBranchWiseCollection(data: any): Observable<any> {
    return this.httpClient.get(environment.apiUrl + `/api/transaction/dashboard/branchWiseCollection?orgnizationId=${data.orgnizationId}&branchId=${data.branchId}&fromDate=${data.fromDate}&toDate=${data.toDate}`, {});
  }

  orgBranchWisePatientVisiCount(data: any): Observable<any> {
    return this.httpClient.get(environment.apiUrl + `/api/transaction/dashboard/branchWisePatientVisiCount?orgnizationId=${data.orgnizationId}&branchId=${data.branchId}&fromDate=${data.fromDate}&toDate=${data.toDate}`, {});
  }

  orgDashboardReferralSummary(data: any): Observable<any> {
    return this.httpClient.get(environment.apiUrl + `/api/transaction/dashboard/dashboardReferralSummary?orgnizationId=${data.orgnizationId}&branchId=${data.branchId}&fromDate=${data.fromDate}&toDate=${data.toDate}`, {});
  }

  getDashboardDailyRecords(data: any): Observable<any> {
    return this.httpClient.get(environment.apiUrl + `/api/transaction/dashboard/dailyRecords?orgnizationId=${data.orgnizationId}&branchId=${data.branchId}&fromDate=${data.fromDate}&toDate=${data.toDate}`, {});
  }

  getBranchByOrganizationId(event: any): Observable<any> {
    return this.httpClient.post(environment.apiUrl + '/api/branch/getBranchByOrganizationId', {}, { params: buildHttpParams(event) });
  }
  getAllState(event: any): Observable<any> {
    return this.httpClient.post(environment.apiUrl + '/api/mstState/getAll', {}, { params: buildHttpParams(event) });
  }
  getAllServiceType(event: any): Observable<any> {
    return this.httpClient.post(environment.apiUrl + '/api/master/mstServiceType/getAll', {}, { params: buildHttpParams(event) });
  }
  getAllReminder(event: any): Observable<any> {
    return this.httpClient.post(environment.apiUrl + '/api/master/reminder/getAll', {}, { params: buildHttpParams(event) });
  }
  getAllCoupon(event: any): Observable<any> {
    return this.httpClient.post(environment.apiUrl + '/api/master/coupon/getAll', {}, { params: buildHttpParams(event) });
  }
  getByCouponCode(couponCode: any): Observable<any> {
    return this.httpClient.get(environment.apiUrl + `/api/master/coupon/getByCouponCode?couponCode=${couponCode}`, {},);
  }
  getAllTitle(event: any): Observable<any> {
    return this.httpClient.post(environment.apiUrl + '/api/mstTitle/getAll', {}, { params: buildHttpParams(event) });
  }
  getAllReferedBy(event: any): Observable<any> {
    return this.httpClient.post(environment.apiUrl + '/api/master/referedBy/getAll', {}, { params: buildHttpParams(event) });
  }
  getAllBranchSubscription(event: any): Observable<any> {
    return this.httpClient.post(environment.apiUrl + '/api/master/branchSubscription/getAll', {}, { params: buildHttpParams(event) });
  }
  getAllPlan(event: any): Observable<any> {
    return this.httpClient.post(environment.apiUrl + '/api/master/mstPlan/getAll', {}, { params: buildHttpParams(event) });
  }
  getAllService(event: any): Observable<any> {
    return this.httpClient.post(environment.apiUrl + '/api/master/mstService/getAll', {}, { params: buildHttpParams(event) });
  }
  getAllUnit(event: any): Observable<any> {
    return this.httpClient.get(environment.apiUrl + '/api/unit/getAll', { params: buildHttpParams(event) });
  }
  getAllItem(event: any): Observable<any> {
    return this.httpClient.get(environment.apiUrl + '/api/item/getAll', { params: buildHttpParams(event) });
  }
  getAllSupplier(event: any): Observable<any> {
    return this.httpClient.get(environment.apiUrl + '/api/supplier/getAll', { params: buildHttpParams(event) });
  }
  getAllCategoryMaster(event: any): Observable<any> {
    return this.httpClient.get(environment.apiUrl + '/api/categoryMaster/getAll', { params: buildHttpParams(event) });
  }
  getAllStockLedger(event: any): Observable<any> {
    return this.httpClient.get(environment.apiUrl + '/api/stockLedger/getAll', { params: buildHttpParams(event) });
  }
  getAllPurchase(event: any): Observable<any> {
    return this.httpClient.get(environment.apiUrl + '/api/purchase/getAll', { params: buildHttpParams(event) });
  }
  getPurchaseById(id: any): Observable<any> {
    return this.httpClient.get(environment.apiUrl + `/api/purchase/getById?id=${id}`, {});
  }
  getAllLoan(event: any): Observable<any> {
    return this.httpClient.get(environment.apiUrl + '/api/loan/getAll', { params: buildHttpParams(event) });
  }
  getLoanById(id: any): Observable<any> {
    return this.httpClient.get(environment.apiUrl + `/api/loan/getById?id=${id}`);
  }
  getLoanEmiSchedule(loanId: any): Observable<any> {
    return this.httpClient.get(environment.apiUrl + `/api/loan-emi/schedule?loanId=${loanId}`);
  }
  getAllBranchServiceMapping(event: any): Observable<any> {
    return this.httpClient.get(environment.apiUrl + '/api/master/branchServiceMapping/getAll', { params: buildHttpParams(event) });
  }
  getAllBranchPlanMapping(event: any): Observable<any> {
    return this.httpClient.get(environment.apiUrl + '/api/master/branchPlanMapping/getAllByBranchId', { params: buildHttpParams(event) });
  }
  getAllPlanServiceMapping(event: any): Observable<any> {
    return this.httpClient.get(environment.apiUrl + '/api/master/planServiceMapping/getAllByPlanId', { params: buildHttpParams(event) });
  }

  getAllDoctorCommission(): Observable<any> {
    return this.httpClient.get(environment.apiUrl + '/api/master/doctorCommission/getAll', {});
  }

  getDoctorCommissionByDoctorId(doctorId: any): Observable<any> {
    return this.httpClient.get(environment.apiUrl + `/api/master/doctorCommission/getByDoctorId?doctorId=${doctorId}`, {});
  }
  getAllPaymentModeDetailsConfig(selectePaymentModeId: any, organizationId: any): Observable<any> {
    return this.httpClient.get(environment.apiUrl + `/api/master/paymentDetails/getByPaymentModeIdAndOrganizationId?paymentModeId=${selectePaymentModeId}&organizationId=${organizationId}&dropdown=true`, {},);
  }

  getByUserType(userType: any): Observable<any> {
    return this.httpClient.get(environment.apiUrl + `/api/master/mstDocumentType/getByUserType?userType=${userType}`, {},);
  }

  getAllRowType(event: any): Observable<any> {
    return this.httpClient.post(environment.apiUrl + '/api/mstRowType/getAll', {},
      // { params: buildHttpParams(event) }
    );
  }
  getAllReportRowType(event: any): Observable<any> {
    return this.httpClient.post(environment.apiUrl + '/api/mstReportRowType/getAll', {},
      { params: buildHttpParams(event) }
    );
  }
  getAllReportType(event: any): Observable<any> {
    return this.httpClient.post(environment.apiUrl + '/api/master/mstReportType/getAll', {},
      { params: buildHttpParams(event) }
    );
  }
  getAllOrganization(event: any): Observable<any> {
    return this.httpClient.get(environment.apiUrl + '/api/organizationMaster/getAll', { params: buildHttpParams(event) });
  }
  private buildHttpParams(event: any): HttpParams {
    let params = new HttpParams();
    if (event) {
      Object.keys(event).forEach(key => {
        if (event[key] !== null && event[key] !== undefined && event[key] !== '') {
          params = params.set(key, event[key]);
        }
      });
    }
    return params;
  }


  getAllTests(event: any): Observable<any> {
    const params = this.buildHttpParams(event);
    return this.httpClient.get(`${environment.apiUrl}/api/admin/tests`, { params });
  }

  getBranchTestsProfile(event: any): Observable<any> {
    const params = this.buildHttpParams(event);
    const currentUserStr = localStorage.getItem('currentUser');
    const currentUser = currentUserStr ? JSON.parse(currentUserStr) : null;
    const branchId = currentUser?.branchId;
    let url = `${environment.apiUrl}/api/mstBranchProfile/getByBranchId`;
    if (branchId !== undefined && branchId !== null && branchId !== '' && branchId !== 'null') {
      url += `?branchId=${branchId}`;
    }
    return this.httpClient.get(url, { params });
  }
  getStaffAuthoritySign(branchId: any, isStaff: any): Observable<any> {

    return this.httpClient.get(`${environment.apiUrl}/api/branch/remainingAuthority?branchId=${branchId}&isStaff=${isStaff}`);
  }

  verifyStaffPasskey(branchId: any, passKey: any, documentId?: any): Observable<any> {
    let url = `${environment.apiUrl}/api/branch/validatePassKey?branchId=${branchId}&passKey=${passKey}`;
    if (documentId !== null && documentId !== undefined) {
      url += `&documentId=${documentId}`;
    }
    return this.httpClient.post(url, {});
  }

  getMyManagerList(branchId: any, isStaff: any): Observable<any> {

    return this.httpClient.get(`${environment.apiUrl}/api/branch/getStaffAdminHead?branchId=${branchId}&isStaff=${isStaff}`);
  }
  getAllBranchTests(event: any): Observable<any> {
    const params = this.buildHttpParams(event);
    return this.httpClient.get(`${environment.apiUrl}/api/mstBranchTest/getAll`, { params });
  }

  getAllBranchProfileTests(search: any, branchId: any): Observable<any> {
    return this.httpClient.get(`${environment.apiUrl}/api/mstBranchProfile/search?searchParam=${search}&branchId=${branchId}`);
  }


  getAllHeadBranch(event: any): Observable<any> {
    return this.httpClient.post(environment.apiUrl + '/api/headBranch/getAll', {}, { params: buildHttpParams(event) });
  }


  getAllSuperAdmin(event: any): Observable<any> {
    return this.httpClient.post(environment.apiUrl + '/api/superadmin/getAll', {}, { params: buildHttpParams(event) });
  }

  getAllAdmin(event: any): Observable<any> {
    return this.httpClient.post(environment.apiUrl + '/api/admin/getAll', {}, { params: buildHttpParams(event) });
  }
  getAllVendor(event: any): Observable<any> {
    return this.httpClient.post(environment.apiUrl + '/api/vendor/getAll', {}, { params: buildHttpParams(event) });
  }

  getAllExpense(data: any, event: any): Observable<any> {
    return this.httpClient.post(environment.apiUrl + '/api/trnExpense/getAll', data, { params: buildHttpParams(event) });
  }

  getTrnExpenseById(id: any): Observable<any> {
    return this.httpClient.get(environment.apiUrl + `/api/trnExpense/getById?id=${id}`);
  }

  getAllLedgerReport(data: any, event: any): Observable<any> {
    return this.httpClient.post(environment.apiUrl + `/api/trnLedger/getAllLedger`, data, { params: buildHttpParams(event) });
  }

  getCustomeReport(data: any, event: any): Observable<any> {
    return this.httpClient.post(environment.apiUrl + `/api/reports/exportReport`, data, { params: buildHttpParams(event) });
  }

  getAllBranchManager(event: any): Observable<any> {
    return this.httpClient.post(environment.apiUrl + '/api/branchHead/getAll', {}, { params: buildHttpParams(event) });
  }


  // localhost:9002/api/mstTaluka/getByDistrictId?districtId=1
  getAllDistrictByStateId(stateId: any) {
    return this.httpClient.get<any[]>(
      `${environment.apiUrl}/api/mstDistrict/getByStateId?stateId=` + stateId,
      {});
  }
  getAllTalukaByDistrictId(districtId: any) {
    return this.httpClient.get<any[]>(
      `${environment.apiUrl}/api/mstTaluka/getByDistrictId?districtId=` + districtId,
      {});
  }
  saveState(stateData: any) {
    return this.httpClient.post<any>(environment.apiUrl + '/api/mstState/save', stateData);
  }

  saveServiceType(serviceTypeData: any) {
    return this.httpClient.post<any>(environment.apiUrl + '/api/master/mstServiceType/save', serviceTypeData);
  }
  saveReminder(reminderData: any) {
    return this.httpClient.post<any>(environment.apiUrl + '/api/master/reminder/save', reminderData);
  }
  saveCoupon(couponData: any) {
    return this.httpClient.post<any>(environment.apiUrl + '/api/master/coupon/save', couponData);
  }
  saveReferedBy(referedByData: any) {
    return this.httpClient.post<any>(environment.apiUrl + '/api/master/referedBy/save', referedByData);
  }
  saveBranchSubscription(couponData: any) {
    return this.httpClient.post<any>(environment.apiUrl + '/api/master/branchSubscription/save', couponData);
  }

  savePlan(planData: any) {
    return this.httpClient.post<any>(environment.apiUrl + '/api/master/mstPlan/save', planData);
  }

  saveBranchServiceMap(branchServiceMapData: any) {
    return this.httpClient.post<any>(environment.apiUrl + '/api/master/branchServiceMapping/save', branchServiceMapData);
  }
  saveBranchPlanMapping(branchPlanMapData: any) {
    return this.httpClient.post<any>(environment.apiUrl + '/api/master/branchPlanMapping/save', branchPlanMapData);
  }
  savePlanServiceMapping(planServiceMapData: any) {
    return this.httpClient.post<any>(environment.apiUrl + '/api/master/planServiceMapping/save', planServiceMapData);
  }
  saveService(serviceTypeData: any) {
    return this.httpClient.post<any>(environment.apiUrl + '/api/master/mstService/save', serviceTypeData);
  }
  saveUnit(unitData: any) {
    return this.httpClient.post<any>(environment.apiUrl + '/api/unit/save', unitData);
  }
  saveItem(itemData: any) {
    return this.httpClient.post<any>(environment.apiUrl + '/api/item/save', itemData);
  }
  saveSupplier(supplierData: any) {
    return this.httpClient.post<any>(environment.apiUrl + '/api/supplier/save', supplierData);
  }
  saveCategoryMaster(categoryData: any) {
    return this.httpClient.post<any>(environment.apiUrl + '/api/categoryMaster/save', categoryData);
  }
  saveStockLedger(stockLedgerData: any) {
    return this.httpClient.post<any>(environment.apiUrl + '/api/stockLedger/save', stockLedgerData);
  }
  savePurchase(purchaseData: any) {
    return this.httpClient.post<any>(environment.apiUrl + '/api/purchase/save', purchaseData);
  }
  saveLoan(loanData: any): Observable<any> {
    return this.httpClient.post<any>(environment.apiUrl + '/api/loan/save', loanData);
  }
  forceCloseLoan(loanId: any, forceCloseDate: any, amount: any, remarks: any): Observable<any> {
    return this.httpClient.post<any>(environment.apiUrl + `/api/loan/force-close?loanId=${loanId}&forceCloseDate=${forceCloseDate}&amount=${amount}&remarks=${remarks}`, {});
  }
  payLoanEmi(emiData: any): Observable<any> {
    return this.httpClient.post<any>(environment.apiUrl + '/api/loan-emi/pay', emiData);
  }
  bounceLoanEmi(emiData: any): Observable<any> {
    return this.httpClient.post<any>(environment.apiUrl + '/api/loan-emi/bounce', emiData);
  }
  saveDoctorCommission(stateData: any) {
    return this.httpClient.post<any>(environment.apiUrl + '/api/master/doctorCommission/save', stateData);
  }

  saveDoctorCommissionTransaction(data: any): Observable<any> {
    return this.httpClient.post<any>(environment.apiUrl + '/api/transaction/doctorCommissionTransaction/save', data).pipe(
      catchError((err) => {
        console.warn('API save failed, using localStorage fallback', err);
        const transactions = JSON.parse(localStorage.getItem('doctor_commission_transactions') || '[]');
        data.id = transactions.length + 1;
        transactions.push(data);
        localStorage.setItem('doctor_commission_transactions', JSON.stringify(transactions));
        return of({ status: 'SUCCESS', message: 'Saved successfully (fallback)', data: data });
      })
    );
  }

  getAllDoctorCommissionTransaction(event?: any): Observable<any> {
    let params = new HttpParams();
    if (event) {
      if (event.page !== undefined && event.page !== null) {
        params = params.set('page', String(event.page));
      }
      if (event.size !== undefined && event.size !== null) {
        params = params.set('size', String(event.size));
      }
      if (event.sortBy) {
        params = params.set('sortBy', String(event.sortBy));
      }
      if (event.sortDir) {
        params = params.set('sortDir', String(event.sortDir));
      }
      if (event.searchParam !== undefined && event.searchParam !== null && String(event.searchParam).trim() !== '') {
        params = params.set('searchParam', String(event.searchParam).trim());
      }
      if (event.doctorId !== undefined && event.doctorId !== null && Number(event.doctorId) !== 0) {
        params = params.set('doctorId', String(event.doctorId));
      }
      if (event.patientId !== undefined && event.patientId !== null) {
        params = params.set('patientId', String(event.patientId));
      }
      if (event.billId !== undefined && event.billId !== null) {
        params = params.set('billId', String(event.billId));
      }
      if (event.status !== undefined && event.status !== null && String(event.status).trim() !== '') {
        params = params.set('status', String(event.status).trim());
      }
      if (event.activeFlag !== undefined && event.activeFlag !== null && String(event.activeFlag).trim() !== '') {
        params = params.set('activeFlag', String(event.activeFlag).trim());
      }
      if (event.fromDate) {
        params = params.set('fromDate', String(event.fromDate));
      }
      if (event.toDate) {
        params = params.set('toDate', String(event.toDate));
      }
    }

    return this.httpClient.get<any>(
      `${environment.apiUrl}/api/transaction/doctorCommissionTransaction/getAll`,
      { params }
    ).pipe(
      map((res: any) => {
        if (res && res.content !== undefined) {
          return {
            status: 'SUCCESS',
            data: res.content,
            content: res.content,
            totalElements: res.totalElements !== undefined ? res.totalElements : res.content.length,
            totalPages: res.totalPages || 1,
            size: res.size || 10,
            number: res.number || 0
          };
        }
        const list = Array.isArray(res) ? res : (res?.data || (res ? [res] : []));
        return {
          status: 'SUCCESS',
          data: list,
          content: list,
          totalElements: list.length,
          totalPages: 1,
          size: list.length,
          number: 0
        };
      }),
      catchError((err) => {
        console.warn('API getAll failed, using localStorage fallback', err);
        let transactions = JSON.parse(localStorage.getItem('doctor_commission_transactions') || '[]');
        if (event) {
          if (event.doctorId) {
            transactions = transactions.filter((t: any) => Number(t.doctorId) === Number(event.doctorId));
          }
          if (event.status) {
            transactions = transactions.filter((t: any) => t.status === event.status);
          }
          if (event.searchParam) {
            const s = event.searchParam.toLowerCase();
            transactions = transactions.filter((t: any) =>
              (t.patientName || '').toLowerCase().includes(s) ||
              String(t.billId || '').includes(s)
            );
          }
        }
        return of({
          status: 'SUCCESS',
          data: transactions,
          content: transactions,
          totalElements: transactions.length,
          totalPages: Math.ceil(transactions.length / (event?.size || 10)) || 1,
          size: event?.size || 10,
          number: event?.page || 0
        });
      })
    );
  }

  getDoctorCommissionTransactionByDoctorId(doctorId: any): Observable<any> {
    return this.httpClient.get<any>(`${environment.apiUrl}/api/transaction/doctorCommissionTransaction/byDoctor/${doctorId}`).pipe(
      map((res: any) => {
        const list = Array.isArray(res) ? res : (res?.data || res?.content || (res ? [res] : []));
        return {
          status: 'SUCCESS',
          data: list,
          content: list,
          totalElements: list.length
        };
      }),
      catchError((err) => {
        console.warn('API getByDoctorId failed', err);
        return of({
          status: 'ERROR',
          data: [],
          content: [],
          totalElements: 0
        });
      })
    );
  }

  saveDoctorCommissionSettlement(data: any): Observable<any> {
    return this.httpClient.post<any>(environment.apiUrl + '/api/transaction/doctorCommissionSettlement/save', data).pipe(
      catchError((err) => {
        console.warn('API save failed, using localStorage fallback', err);
        const settlements = JSON.parse(localStorage.getItem('doctor_commission_settlements') || '[]');
        data.id = settlements.length + 1;
        settlements.push(data);
        localStorage.setItem('doctor_commission_settlements', JSON.stringify(settlements));
        
        // Update transaction status to SETTLED for the matching transactions!
        let transactions = JSON.parse(localStorage.getItem('doctor_commission_transactions') || '[]');
        transactions = transactions.map((t: any) => {
          if (t.doctorId === data.doctorId && t.status === 'PENDING') {
            t.status = 'SETTLED';
            t.settlementId = data.id;
          }
          return t;
        });
        localStorage.setItem('doctor_commission_transactions', JSON.stringify(transactions));
        
        return of({ status: 'SUCCESS', message: 'Settlement saved successfully (fallback)', data: data });
      })
    );
  }

  getAllDoctorCommissionSettlement(event: any): Observable<any> {
    return this.httpClient.post<any>(environment.apiUrl + '/api/transaction/doctorCommissionSettlement/getAll', event).pipe(
      catchError((err) => {
        console.warn('API getAll failed, using localStorage fallback', err);
        let settlements = JSON.parse(localStorage.getItem('doctor_commission_settlements') || '[]');
        if (event && event.doctorId) {
          settlements = settlements.filter((s: any) => s.doctorId === event.doctorId);
        }
        return of({ status: 'SUCCESS', data: settlements, content: settlements, totalElements: settlements.length });
      })
    );
  }

  savePaymentModeDetailsConfig(stateData: any) {
    return this.httpClient.post<any>(environment.apiUrl + '/api/master/paymentDetails/save', stateData);
  }

  saveDocumentType(stateData: any) {
    return this.httpClient.post<any>(environment.apiUrl + '/api/master/mstDocumentType/save', stateData);
  }

  saveRowType(stateData: any) {
    return this.httpClient.post<any>(environment.apiUrl + '/api/mstRowType/save', stateData);
  }
  saveReportRowType(stateData: any) {
    return this.httpClient.post<any>(environment.apiUrl + '/api/mstReportRowType/save', stateData);
  }
  saveReportType(stateData: any) {
    return this.httpClient.post<any>(environment.apiUrl + '/api/mstReportType/save', stateData);
  }
  saveTest(stateData: any) {
    return this.httpClient.post<any>(environment.apiUrl + '/api/mstTest/save', stateData);
  }

  saveTestProfile(stateData: any) {
    return this.httpClient.post<any>(environment.apiUrl + '/api/mstBranchProfile/save', stateData);
  }

  saveTestBranch(stateData: any) {
    return this.httpClient.post<any>(environment.apiUrl + '/api/mstBranchTest/save', stateData);
  }

  getBranchTestById(id: any): Observable<any> {
    return this.httpClient.get<any>(`${environment.apiUrl}/api/mstBranchTest/getById?id=${id}`);
  }
  saveBulkTestBranch(stateData: any) {
    return this.httpClient.post<any>(environment.apiUrl + '/api/mstBranchTest/assignAllTestsToBranch', stateData);
  }

  saveBulkProfileBranch(stateData: any) {
    return this.httpClient.post<any>(environment.apiUrl + '/api/mstBranchTest/assignAllProfilesToBranch', stateData);
  }


  saveHeadBranch(stateData: any) {
    return this.httpClient.post<any>(environment.apiUrl + '/api/organizationMaster/save', stateData);
  }

  getByOrganizationId(organizationId: any) {
    return this.httpClient.get<any>(environment.apiUrl + `/api/organizationMaster/getByOrganizationId?organizationId=${organizationId}`);
  }

  getByUserIdDocumens(userId: any) {
    return this.httpClient.get<any>(environment.apiUrl + `/api/organizationMaster/getByOrganizationId?organizationId=${userId}`);
  }
  saveSuperAdmin(stateData: any) {
    return this.httpClient.post<any>(environment.apiUrl + '/api/superadmin/save', stateData);
  }
  saveAdmin(stateData: any) {
    return this.httpClient.post<any>(environment.apiUrl + '/api/admin/save', stateData);
  }

  saveVendor(stateData: any) {
    return this.httpClient.post<any>(environment.apiUrl + '/api/vendor/save', stateData);
  }


  saveBranchManager(stateData: any) {
    return this.httpClient.post<any>(environment.apiUrl + '/api/branchHead/save', stateData);
  }

  activeInactiveBranchManager(dto: { userId: number; activeFlag: string }): Observable<any> {
    return this.httpClient.put<any>(environment.apiUrl + '/api/branchHead/activeInactive', dto);
  }

  saveLeaveType(leaveTypeData: any): Observable<any> {
    return this.httpClient.post(environment.apiUrl + '/api/master/mstLeaveType/save', leaveTypeData, { responseType: 'text' });
  }

  getAllLeaveTypes(event: any): Observable<any> {
    return this.httpClient.get(environment.apiUrl + '/api/master/mstLeaveType/getAll', { params: buildHttpParams(event) });
  }

  getLeaveTypeById(id: number): Observable<any> {
    return this.httpClient.get(environment.apiUrl + `/api/master/mstLeaveType/getById?id=${id}`);
  }

  activeInactiveLeaveType(id: number, activeFlag: string): Observable<any> {
    const params = new HttpParams()
      .set('id', id.toString())
      .set('activeFlag', activeFlag);
    return this.httpClient.post(environment.apiUrl + '/api/master/mstLeaveType/activeInactive', null, { params, responseType: 'text' });
  }

  saveLeaveAllocation(leaveAllocationData: any): Observable<any> {
    return this.httpClient.post(environment.apiUrl + '/api/master/leaveAllocation/save', leaveAllocationData, { responseType: 'text' });
  }

  getAllLeaveAllocations(event: any): Observable<any> {
    return this.httpClient.get(environment.apiUrl + '/api/master/leaveAllocation/getAll', { params: buildHttpParams(event) });
  }

  getLeaveAllocationById(id: number): Observable<any> {
    return this.httpClient.get(environment.apiUrl + `/api/master/leaveAllocation/getById?id=${id}`);
  }

  activeInactiveLeaveAllocation(id: number, activeFlag: string): Observable<any> {
    const params = new HttpParams()
      .set('id', id.toString())
      .set('activeFlag', activeFlag);
    return this.httpClient.post(environment.apiUrl + '/api/master/leaveAllocation/activeInactive', null, { params, responseType: 'text' });
  }

  saveDoctor(stateData: any) {
    return this.httpClient.post<any>(environment.apiUrl + '/api/doctor/save', stateData);
  }

  saveStaffPermission(permissionData: any) {
    return this.httpClient.post<any>(environment.apiUrl + '/api/StaffPermision/save', permissionData);
  }

  getStaffPermissionByUserId(userId: any) {
    return this.httpClient.get<any>(environment.apiUrl + '/api/StaffPermision/getByUserId?id=' + userId)
  }

  getModulesByActiveFlag() {
    return this.httpClient.post<any[]>(
      `${environment.apiUrl}/api/MstModule/getAll`,
      {},
      { params: { dropdown: true } }
    );
  }


  getPaymentHistory(id: any) {
    return this.httpClient.get<any>(environment.apiUrl + `/api/trascation/payment/history?trnPaymentDetailsId=${id}`)
  }

  savePartialPayment(permissionData: any) {
    return this.httpClient.post<any>(environment.apiUrl + '/api/trascation/payment/savePartialPayment', permissionData);
  }

  getPaymentMode() {
    return this.httpClient.post<any>(environment.apiUrl + `/api/master/paymentMode/getAll`, {})
  }

  getPaymentDetailsByModeIdAndOrganizationId(paymentModeId: any, organizationId: any) {
    return this.httpClient.get<any>(environment.apiUrl + `/api/master/paymentDetails/getByPaymentModeIdAndOrganizationId?paymentModeId=${paymentModeId}&organizationId=${organizationId}&dropdown=false`)
  }

  getStaticDropdown(data: any[]) {
    return (search: string) => {
      const filtered = data.filter(x =>
        Object.values(x).some(v =>
          String(v).toLowerCase().includes(search.toLowerCase())
        )
      );

      return of({ content: filtered });
    };
  }

  getPaymentReceiptReport(id: any, isLetterHead: boolean = true, isPartialPayment: boolean = false): Observable<any> {
    let url = environment.apiUrl + `/api/reports/paymentReceiptReport?paymentDetailsId=${id}&format=pdf&isLetterHead=${isLetterHead}`;
    if (isPartialPayment) {
      url += `&isPartialPayment=true`;
    }
    return this.httpClient.post(url, {});
  }

  getCustomBillReceiptReport(customBillId: any, isLetterHead: boolean = true, format: string = 'pdf'): Observable<any> {
    const url = `${environment.apiUrl}/api/reports/customBillReceiptReport?customBillId=${customBillId}&format=${format}&isLetterHead=${isLetterHead}`;
    return this.httpClient.get(url);
  }

  getWorkListReport(params: any): Observable<any> {
    const url = `${environment.apiUrl}/api/reports/workListReport`;
    return this.httpClient.post(url, {}, { params: buildHttpParams(params) });
  }

  saveEmployeeLeaveLedger(data: any): Observable<any> {
    return this.httpClient.post(environment.apiUrl + '/api/transaction/employeeLeaveLedger/save', data, { responseType: 'text' });
  }

  getAllEmployeeLeaveLedger(event: any): Observable<any> {
    return this.httpClient.get(environment.apiUrl + '/api/transaction/employeeLeaveLedger/getAll', { params: buildHttpParams(event) });
  }

  getEmployeeLeaveLedgerById(id: number): Observable<any> {
    return this.httpClient.get(environment.apiUrl + `/api/transaction/employeeLeaveLedger/getById?id=${id}`);
  }

  getLeaveDetailsByUserId(userId: number): Observable<any> {
    return this.httpClient.get(environment.apiUrl + `/api/transaction/employeeLeaveLedger/getDetailsByUserId?userId=${userId}`);
  }

  reviewEmployeeLeaveLedger(payload: { id: number; status: 'APPLICATION_APPROVED' | 'REJECTED'; reviewRemark?: string }): Observable<any> {
    return this.httpClient.post(environment.apiUrl + '/api/transaction/employeeLeaveLedger/review', payload);
  }

  getAllRegularizations(status: string = 'ALL'): Observable<any[]> {
    return this.httpClient.get<any[]>(environment.apiUrl + '/api/hrms/regularization/all', {
      params: { status }
    });
  }

  reviewRegularization(payload: { id: number; status: 'APPROVED' | 'REJECTED'; reviewRemark?: string }): Observable<any> {
    return this.httpClient.post<any>(environment.apiUrl + '/api/hrms/regularization/review', payload);
  }

  getMyNotifications(): Observable<any> {
    return this.httpClient.get<any>(environment.apiUrl + '/api/notifications/my');
  }

  markNotificationRead(id: number): Observable<any> {
    return this.httpClient.post<any>(environment.apiUrl + `/api/notifications/${id}/read`, {});
  }

  markAllNotificationsRead(): Observable<any> {
    return this.httpClient.post<any>(environment.apiUrl + '/api/notifications/mark-all-read', {});
  }

  dismissNotification(id: number): Observable<any> {
    return this.httpClient.delete<any>(environment.apiUrl + `/api/notifications/${id}`);
  }

  getAttendanceList(organizationId: number, yearMonth: number, branchId?: number | null): Observable<any> {
    let url = environment.apiUrl + `/api/attendance/getByOrganizationAndMonth?organizationId=${organizationId}&yearMonth=${yearMonth}`;
    if (branchId !== undefined && branchId !== null && branchId !== 0) {
      url += `&branchId=${branchId}`;
    }
    return this.httpClient.get(url);
  }

  getAttendanceByUser(userId: number, yearMonth: number): Observable<any> {
    return this.httpClient.get(environment.apiUrl + `/api/attendance/getByUserAndMonth?userId=${userId}&yearMonth=${yearMonth}`);
  }

  saveAttendance(data: any): Observable<any> {
    return this.httpClient.post(environment.apiUrl + '/api/attendance/save', data, { responseType: 'text' });
  }

  saveUser(userData: any): Observable<any> {
    return this.httpClient.post<any>(environment.apiUrl + '/api/master/userMaster/save', userData);
  }

  getAllUser(event: any): Observable<any> {
    const currentUserStr = localStorage.getItem('currentUser');
    const currentUser = currentUserStr ? JSON.parse(currentUserStr) : null;
    const roles = Array.isArray(currentUser?.roles) ? currentUser.roles : [currentUser?.role || currentUser?.userType || ''];
    const isAdmin = roles.some((r: any) => ['ADMIN', 'SUP-ADMIN', 'SUPERADMIN', 'SUPER_ADMIN'].includes(String(r).toUpperCase()));

    const params: any = { ...event };
    if (currentUser?.organizationId && params.organizationId === undefined) {
      params.organizationId = currentUser.organizationId;
    }
    if (!isAdmin && currentUser?.branchId && params.branchId === undefined) {
      params.branchId = currentUser.branchId;
    }

    return this.httpClient.get<any[]>(environment.apiUrl + '/api/master/userMaster/getAll', { params: buildHttpParams(params) });
  }

  getUserById(id: any): Observable<any> {
    return this.httpClient.get<any>(environment.apiUrl + `/api/master/userMaster/getById?id=${id}`, {});
  }

  activeInactiveUser(id: any, activeFlag: string): Observable<any> {
    return this.httpClient.post(environment.apiUrl + `/api/master/userMaster/activeInactive?id=${id}&activeFlag=${activeFlag}`, {}, { responseType: 'text' });
  }

  getOrganizationByBranchByUserList(organizationId: any, branchId: any): Observable<any> {
    return this.httpClient.get<any>(environment.apiUrl + `/api/master/userMaster/getOrganizationByBranchByUserList?organizationId=${organizationId}&branchId=${branchId}`);
  }

  // Bank Master APIs
  saveBank(dto: any): Observable<any> {
    return this.httpClient.post<any>(environment.apiUrl + '/api/master/bank/save', dto);
  }
  getAllBank(event: any): Observable<any> {
    return this.httpClient.get<any[]>(environment.apiUrl + '/api/master/bank/getAll', { params: buildHttpParams(event) });
  }
  getBankById(id: any): Observable<any> {
    return this.httpClient.get<any>(environment.apiUrl + `/api/master/bank/getById?id=${id}`);
  }
  activeInactiveBank(id: any, activeFlag: string): Observable<any> {
    return this.httpClient.put(environment.apiUrl + `/api/master/bank/activeInactive?id=${id}&activeFlag=${activeFlag}`, {}, { responseType: 'text' });
  }

  // Bank Branch Master APIs
  saveBankBranch(dto: any): Observable<any> {
    return this.httpClient.post<any>(environment.apiUrl + '/api/master/bankBranch/save', dto);
  }
  getAllBankBranch(event: any): Observable<any> {
    return this.httpClient.get<any[]>(environment.apiUrl + '/api/master/bankBranch/getAll', { params: buildHttpParams(event) });
  }
  getBankBranchById(id: any): Observable<any> {
    return this.httpClient.get<any>(environment.apiUrl + `/api/master/bankBranch/getById?id=${id}`);
  }
  activeInactiveBankBranch(id: any, activeFlag: string): Observable<any> {
    return this.httpClient.put(environment.apiUrl + `/api/master/bankBranch/activeInactive?id=${id}&activeFlag=${activeFlag}`, {}, { responseType: 'text' });
  }
  getBranchesByBank(bankId: any): Observable<any[]> {
    return this.httpClient.get<any[]>(environment.apiUrl + `/api/master/bankBranch/getBranchesByBank?bankId=${bankId}`);
  }

  // Mst Outsource Lab APIs
  saveOutsourceLab(dto: any): Observable<any> {
    return this.httpClient.post<any>(environment.apiUrl + '/api/master/mstOutsourceLab/save', dto);
  }
  getAllOutsourceLab(event: any): Observable<any> {
    return this.httpClient.post<any>(environment.apiUrl + '/api/master/mstOutsourceLab/getAll', {}, { params: buildHttpParams(event) });
  }
  getOutsourceLabById(id: any): Observable<any> {
    return this.httpClient.get<any>(environment.apiUrl + `/api/master/mstOutsourceLab/getById?id=${id}`);
  }
  getOutsourceLabDropdown(): Observable<any> {
    return this.httpClient.post<any>(environment.apiUrl + '/api/master/mstOutsourceLab/getAll', {}, { params: buildHttpParams({ dropDown: true }) });
  }

  // Mst Outsource Lab Test (Pricing & Commission) APIs
  saveOutsourceLabTest(dto: any): Observable<any> {
    return this.httpClient.post<any>(environment.apiUrl + '/api/master/mstOutsourceLabTest/save', dto);
  }
  getAllOutsourceLabTest(event: any): Observable<any> {
    return this.httpClient.post<any>(environment.apiUrl + '/api/master/mstOutsourceLabTest/getAll', {}, { params: buildHttpParams(event) });
  }
  getOutsourceLabTestById(id: any): Observable<any> {
    return this.httpClient.get<any>(environment.apiUrl + `/api/master/mstOutsourceLabTest/getById?id=${id}`);
  }
  getOutsourceBranchTests(branchId: any): Observable<any[]> {
    return this.httpClient.get<any[]>(environment.apiUrl + `/api/master/mstOutsourceLabTest/getOutsourceBranchTests?branchId=${branchId}`);
  }

  // Outsource Lab Transaction & Settlement Ledger APIs
  saveOutsourceLabTransaction(dto: any): Observable<any> {
    return this.httpClient.post<any>(environment.apiUrl + '/api/transaction/outsourceLabTransaction/save', dto);
  }
  saveBatchOutsourceLabTransaction(dtos: any[]): Observable<any> {
    return this.httpClient.post<any>(environment.apiUrl + '/api/transaction/outsourceLabTransaction/saveBatch', dtos);
  }
  getAllOutsourceLabTransaction(event: any): Observable<any> {
    return this.httpClient.get<any>(environment.apiUrl + '/api/transaction/outsourceLabTransaction/getAll', { params: buildHttpParams(event) });
  }
  getOutsourceLabStats(params: any): Observable<any> {
    return this.httpClient.get<any>(environment.apiUrl + '/api/transaction/outsourceLabTransaction/getStats', { params: buildHttpParams(params) });
  }
  settleSingleOutsourceLabTransaction(id: any, req: any): Observable<any> {
    return this.httpClient.post<any>(environment.apiUrl + `/api/transaction/outsourceLabTransaction/settle?id=${id}`, req || {});
  }
  settleBulkOutsourceLabTransaction(req: any): Observable<any> {
    return this.httpClient.post<any>(environment.apiUrl + '/api/transaction/outsourceLabTransaction/settleBulk', req);
  }

  getSalaryDashboard(organizationId: any, yearMonth: any, status?: string, branchId?: any): Observable<any> {
    let url = environment.apiUrl + `/api/master/usersSalary/salaryDashboard?organizationId=${organizationId}&yearMonth=${yearMonth}`;
    if (status) {
      url += `&status=${status}`;
    }
    if (branchId !== undefined && branchId !== null && branchId !== 0) {
      url += `&branchId=${branchId}`;
    }
    return this.httpClient.get<any[]>(url);
  }

  processSalary(requestDto: any): Observable<any> {
    return this.httpClient.post<any>(environment.apiUrl + '/api/master/usersSalary/processSalary', requestDto);
  }

  getEmployeeSalarySlip(userId: any, yearMonth: any, format: string): Observable<any> {
    return this.httpClient.get<any>(environment.apiUrl + `/api/reports/employeeSalarySlip?userId=${userId}&yearMonth=${yearMonth}&format=${format}`);
  }

  // Salary Structure APIs
  saveSalaryStructure(dto: any): Observable<any> {
    return this.httpClient.post<any>(environment.apiUrl + '/api/salaryStructure/save', dto);
  }
  getAllSalaryStructure(): Observable<any[]> {
    return this.httpClient.get<any[]>(environment.apiUrl + '/api/salaryStructure/getAll');
  }
  getSalaryStructureById(id: any): Observable<any> {
    return this.httpClient.get<any>(environment.apiUrl + `/api/salaryStructure/getById?id=${id}`);
  }
  activeInactiveSalaryStructure(id: any): Observable<any> {
    return this.httpClient.post(environment.apiUrl + `/api/salaryStructure/activeInactive?id=${id}`, {});
  }
  getBasicPayByUserId(userId: any): Observable<any> {
    return this.httpClient.get(environment.apiUrl + `/api/master/userMaster/getBasicPayByUserId?userId=${userId}`);
  }

  // Employee Advance Salary APIs
  saveEmployeeAdvance(dto: any): Observable<any> {
    return this.httpClient.post<any>(environment.apiUrl + '/api/employeeAdvance/save', dto);
  }
  getAllEmployeeAdvance(): Observable<any[]> {
    return this.httpClient.get<any[]>(environment.apiUrl + '/api/employeeAdvance/getAll');
  }
  getEmployeeAdvanceById(id: any): Observable<any> {
    return this.httpClient.get<any>(environment.apiUrl + `/api/employeeAdvance/getById?id=${id}`);
  }
  activeInactiveEmployeeAdvance(id: any): Observable<any> {
    return this.httpClient.post(environment.apiUrl + `/api/employeeAdvance/activeInactive?id=${id}`, {});
  }

  // Employee Advance Deduction APIs
  saveEmployeeAdvanceDeduction(dto: any): Observable<any> {
    return this.httpClient.post<any>(environment.apiUrl + '/api/employeeAdvanceDeduction/save', dto);
  }
  getAllEmployeeAdvanceDeduction(): Observable<any[]> {
    return this.httpClient.get<any[]>(environment.apiUrl + '/api/employeeAdvanceDeduction/getAll');
  }
  getEmployeeAdvanceDeductionById(id: any): Observable<any> {
    return this.httpClient.get<any>(environment.apiUrl + `/api/employeeAdvanceDeduction/getById?id=${id}`);
  }
  getEmployeeAdvanceDeductionByUser(userId: any): Observable<any[]> {
    return this.httpClient.get<any[]>(environment.apiUrl + `/api/employeeAdvanceDeduction/getByUser?userId=${userId}`);
  }
  getEmployeeAdvanceDeductionByAdvance(advanceId: any): Observable<any[]> {
    return this.httpClient.get<any[]>(environment.apiUrl + `/api/employeeAdvanceDeduction/getByAdvance?advanceId=${advanceId}`);
  }
  activeInactiveEmployeeAdvanceDeduction(id: any): Observable<any> {
    return this.httpClient.post(environment.apiUrl + `/api/employeeAdvanceDeduction/activeInactive?id=${id}`, {});
  }

  getUsersByOrgAndBranch(organizationId?: any, branchId?: any): Observable<any[]> {
    let url = environment.apiUrl + '/api/master/user/getByOrgAndBranch';
    const params: any = {};
    if (organizationId !== undefined && organizationId !== null) {
      params.organizationId = organizationId;
    }
    if (branchId !== undefined && branchId !== null) {
      params.branchId = branchId;
    }
    return this.httpClient.get<any[]>(url, { params: buildHttpParams(params) });
  }

  getAccessControlUsers(organizationId: any, branchId?: any): Observable<any[]> {
    let url = environment.apiUrl + '/api/master/user/getAccessControlUsers';
    const params: any = { organizationId };
    if (branchId !== undefined && branchId !== null && branchId !== 'ALL' && branchId !== '') {
      params.branchId = branchId;
    }
    return this.httpClient.get<any[]>(url, { params: buildHttpParams(params) });
  }

  getBranchProfileById(id: any): Observable<any> {
    const currentUserStr = localStorage.getItem('currentUser');
    const currentUser = currentUserStr ? JSON.parse(currentUserStr) : null;
    const branchId = currentUser?.branchId || 1;
    return this.httpClient.get<any>(`${environment.apiUrl}/api/mstBranchProfile/getByProfileId?branchId=${branchId}&profileId=${id}`);
  }

  // Department Master APIs
  saveDepartment(dto: any): Observable<any> {
    return this.httpClient.post<any>(environment.apiUrl + '/api/master/department/save', dto);
  }
  getAllDepartment(event: any): Observable<any> {
    return this.httpClient.get<any>(environment.apiUrl + '/api/master/department/getAll', { params: buildHttpParams(event) });
  }
  getDepartmentById(id: any): Observable<any> {
    return this.httpClient.get<any>(environment.apiUrl + `/api/master/department/getById?id=${id}`);
  }
  activeInactiveDepartment(id: any, activeFlag: string): Observable<any> {
    return this.httpClient.put(environment.apiUrl + `/api/master/department/activeInactive?id=${id}&activeFlag=${activeFlag}`, {}, { responseType: 'text' });
  }

  // Designation Master APIs
  saveDesignation(dto: any): Observable<any> {
    return this.httpClient.post<any>(environment.apiUrl + '/api/master/designation/save', dto);
  }
  getAllDesignation(event: any): Observable<any> {
    return this.httpClient.get<any>(environment.apiUrl + '/api/master/designation/getAll', { params: buildHttpParams(event) });
  }
  getDesignationById(id: any): Observable<any> {
    return this.httpClient.get<any>(environment.apiUrl + `/api/master/designation/getById?id=${id}`);
  }
  activeInactiveDesignation(id: any, activeFlag: string): Observable<any> {
    return this.httpClient.put(environment.apiUrl + `/api/master/designation/activeInactive?id=${id}&activeFlag=${activeFlag}`, {}, { responseType: 'text' });
  }

  // Employee Master APIs
  saveEmployee(dto: any): Observable<any> {
    return this.httpClient.post<any>(environment.apiUrl + '/api/master/employee/save', dto);
  }
  getAllEmployee(event: any): Observable<any> {
    return this.httpClient.get<any>(environment.apiUrl + '/api/master/employee/getAll', { params: buildHttpParams(event) });
  }
  getEmployeeById(id: any): Observable<any> {
    return this.httpClient.get<any>(environment.apiUrl + `/api/master/employee/getById?id=${id}`);
  }
  activeInactiveEmployee(id: any, activeFlag: string): Observable<any> {
    return this.httpClient.put(environment.apiUrl + `/api/master/employee/activeInactive?id=${id}&activeFlag=${activeFlag}`, {}, { responseType: 'text' });
  }

  // HRMS Dashboard APIs
  getHrmsDashboardOverview(params?: {
    organizationId?: any;
    branchId?: any;
    departmentId?: any;
    month?: any;
    year?: any;
  }): Observable<any> {
    let httpParams = new HttpParams();
    if (params) {
      if (params.organizationId != null) httpParams = httpParams.set('organizationId', params.organizationId);
      if (params.branchId != null) httpParams = httpParams.set('branchId', params.branchId);
      if (params.departmentId != null) httpParams = httpParams.set('departmentId', params.departmentId);
      if (params.month != null) httpParams = httpParams.set('month', params.month);
      if (params.year != null) httpParams = httpParams.set('year', params.year);
    }
    return this.httpClient.get<any>(environment.apiUrl + '/api/hrms/dashboard/overview', { params: httpParams });
  }

  getHrmsDepartmentAttendance(
    departmentId?: any,
    month?: any,
    year?: any,
    organizationId?: any,
    branchId?: any
  ): Observable<any> {
    let httpParams = new HttpParams();
    if (organizationId != null) httpParams = httpParams.set('organizationId', organizationId);
    if (branchId != null) httpParams = httpParams.set('branchId', branchId);
    if (departmentId != null) httpParams = httpParams.set('departmentId', departmentId);
    if (month != null) httpParams = httpParams.set('month', month);
    if (year != null) httpParams = httpParams.set('year', year);
    return this.httpClient.get<any>(environment.apiUrl + '/api/hrms/dashboard/department-attendance', { params: httpParams });
  }

  getHrmsMonthlyPayroll(month?: any, year?: any, organizationId?: any, branchId?: any): Observable<any> {
    let httpParams = new HttpParams();
    if (organizationId != null) httpParams = httpParams.set('organizationId', organizationId);
    if (branchId != null) httpParams = httpParams.set('branchId', branchId);
    if (month != null) httpParams = httpParams.set('month', month);
    if (year != null) httpParams = httpParams.set('year', year);
    return this.httpClient.get<any>(environment.apiUrl + '/api/hrms/dashboard/monthly-payroll', { params: httpParams });
  }

  // Holiday Master APIs
  saveHoliday(dto: any): Observable<any> {
    return this.httpClient.post(environment.apiUrl + '/api/master/mstHoliday/save', dto, { responseType: 'text' });
  }

  getAllHoliday(): Observable<any> {
    return this.httpClient.get<any>(environment.apiUrl + '/api/master/mstHoliday/getAll');
  }

  getAllActiveHolidayList(): Observable<any> {
    return this.httpClient.get<any>(environment.apiUrl + '/api/master/mstHoliday/getAllActiveList');
  }

  getHolidayById(id: any): Observable<any> {
    return this.httpClient.get<any>(environment.apiUrl + `/api/master/mstHoliday/getById?id=${id}`);
  }

  activeInactiveHoliday(id: any, activeFlag: string): Observable<any> {
    return this.httpClient.post(environment.apiUrl + `/api/master/mstHoliday/activeInactive?id=${id}&activeFlag=${activeFlag}`, {}, { responseType: 'text' });
  }

  // ================= Shift Master APIs =================
  saveShift(dto: any): Observable<any> {
    return this.httpClient.post<any>(environment.apiUrl + '/api/master/mstShift/save', dto);
  }

  updateShift(id: any, dto: any): Observable<any> {
    return this.httpClient.post<any>(environment.apiUrl + `/api/master/mstShift/update?id=${id}`, dto);
  }

  getShiftById(id: any, orgId: any, branchId: any): Observable<any> {
    return this.httpClient.get<any>(environment.apiUrl + `/api/master/mstShift/getById?id=${id}&orgId=${orgId}&branchId=${branchId}`);
  }

  getAllShifts(orgId?: any, branchId?: any): Observable<any> {
    const oId = orgId || '';
    const bId = branchId || '';
    return this.httpClient.get<any>(environment.apiUrl + `/api/master/mstShift/getAll?orgId=${oId}&branchId=${bId}`);
  }

  getAllActiveShifts(orgId?: any, branchId?: any): Observable<any> {
    const oId = orgId || '';
    const bId = branchId || '';
    return this.httpClient.get<any>(environment.apiUrl + `/api/master/mstShift/getAllActiveList?orgId=${oId}&branchId=${bId}`);
  }

  activeInactiveShift(id: any, orgId: any, branchId: any, activeFlag: string): Observable<any> {
    return this.httpClient.post(environment.apiUrl + `/api/master/mstShift/activeInactive?id=${id}&orgId=${orgId}&branchId=${branchId}&activeFlag=${activeFlag}`, {}, { responseType: 'text' });
  }

  // ================= Employee Shift Assignment APIs =================
  saveEmployeeShiftAssignment(dto: any): Observable<any> {
    return this.httpClient.post<any>(environment.apiUrl + '/api/master/employeeShiftAssignment/save', dto);
  }

  updateEmployeeShiftAssignment(id: any, dto: any): Observable<any> {
    return this.httpClient.post<any>(environment.apiUrl + `/api/master/employeeShiftAssignment/update?id=${id}`, dto);
  }

  getEmployeeShiftAssignmentById(id: any, orgId: any, branchId: any): Observable<any> {
    return this.httpClient.get<any>(environment.apiUrl + `/api/master/employeeShiftAssignment/getById?id=${id}&orgId=${orgId}&branchId=${branchId}`);
  }

  getAllEmployeeShiftAssignments(orgId?: any, branchId?: any): Observable<any> {
    const oId = orgId || '';
    const bId = branchId || '';
    return this.httpClient.get<any>(environment.apiUrl + `/api/master/employeeShiftAssignment/getAll?orgId=${oId}&branchId=${bId}`);
  }

  getAllActiveEmployeeShiftAssignments(orgId?: any, branchId?: any): Observable<any> {
    const oId = orgId || '';
    const bId = branchId || '';
    return this.httpClient.get<any>(environment.apiUrl + `/api/master/employeeShiftAssignment/getAllActiveList?orgId=${oId}&branchId=${bId}`);
  }

  getShiftAssignmentsByEmployee(employeeId: any): Observable<any> {
    return this.httpClient.get<any>(environment.apiUrl + `/api/master/employeeShiftAssignment/getByEmployeeId?employeeId=${employeeId}`);
  }

  getApplicableShiftForDate(employeeId: any, date: string): Observable<any> {
    return this.httpClient.get<any>(environment.apiUrl + `/api/master/employeeShiftAssignment/getApplicableShift?employeeId=${employeeId}&date=${date}`);
  }

  activeInactiveEmployeeShiftAssignment(id: any, orgId: any, branchId: any, activeFlag: string): Observable<any> {
    return this.httpClient.post(environment.apiUrl + `/api/master/employeeShiftAssignment/activeInactive?id=${id}&orgId=${orgId}&branchId=${branchId}&activeFlag=${activeFlag}`, {}, { responseType: 'text' });
  }
}


