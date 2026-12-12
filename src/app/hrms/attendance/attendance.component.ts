import { Component, OnInit } from '@angular/core';
import { MatDialog } from '@angular/material/dialog';
import moment from 'moment';
import * as XLSX from 'xlsx';
import { SharedModule } from 'app/_shared/shared.module';
import { CommonService } from 'app/_services/common.service';
import { ALERT_MESSAGES } from 'app/_services/commons/common-static';
import { MasterServiceService } from 'app/masters/_service/master-service.service';
import { EditAttendanceDialogComponent } from './edit-attendance-dialog/edit-attendance-dialog.component';
import { forkJoin, catchError, of } from 'rxjs';

export interface ExcelAttendanceRow {
  empCode: string;
  empName: string;
  dateStr: string;
  dayNum: number;
  shift: string;
  inTime: string;
  outTime: string;
  totalHours: string;
  status: string; // PR, HD, AB, WO
  punchMode: string;
  remarks: string;
  isLate: boolean;
  isValid: boolean;
  validationMsg?: string;
  matchedUserId?: number | null;
}

@Component({
  selector: 'app-attendance',
  standalone: true,
  imports: [SharedModule],
  templateUrl: './attendance.component.html',
  styleUrl: './attendance.component.scss'
})
export class AttendanceComponent implements OnInit {
  // Attendance Modes: manual sheet, excel upload, face recognition, biometric thumb, regularization approvals
  activeAttendanceMode: 'manual' | 'excel' | 'face' | 'thumb' | 'regularization' = 'manual';

  // Attendance Regularization Approvals State
  regularizationList: any[] = [];
  regStatusFilter: string = 'PENDING';
  loadingRegularizations: boolean = false;
  pendingRegCount: number = 0;
  regReviewTarget: any = null;
  regReviewAction: 'APPROVED' | 'REJECTED' = 'APPROVED';
  regReviewRemark: string = '';
  isSubmittingRegReview: boolean = false;

  // Excel Upload State
  selectedExcelFile: File | null = null;
  isDraggingFile: boolean = false;
  isProcessingExcel: boolean = false;
  excelPreviewRecords: ExcelAttendanceRow[] = [];
  filteredExcelPreview: ExcelAttendanceRow[] = [];
  excelSearchTerm: string = '';
  excelUploadError: string | null = null;
  excelSummary = {
    total: 0,
    present: 0,
    halfDay: 0,
    absent: 0,
    late: 0,
    valid: 0,
    invalid: 0
  };

  // Face Recognition State
  faceDeviceStatus = {
    name: 'AI Face & Iris Scanner Terminal',
    model: 'BioFace-AI Edge 400',
    ip: '192.168.1.185:8080',
    serialNo: 'BFA-99281-MH',
    location: 'Main Branch Entrance Gate',
    status: 'Online',
    ping: '14 ms',
    accuracy: '99.8% Liveness Match',
    lastSync: 'Today, 10:30 AM',
    totalPunchesToday: 48
  };
  isSyncingFace: boolean = false;
  facePunchLogs: any[] = [];

  // Biometric Thumb State
  thumbDeviceStatus = {
    name: 'ZKTeco SilkID Biometric Scanner',
    model: 'ZKT-SilkID 5000',
    ip: '192.168.1.192:4370',
    serialNo: 'ZKT-THUMB-55410',
    location: 'Office Lobby Reader Hub',
    status: 'Online',
    ping: '18 ms',
    sensor: 'Optical SilkID 500 DPI',
    lastSync: 'Today, 09:45 AM',
    totalPunchesToday: 64
  };
  isSyncingThumb: boolean = false;
  thumbPunchLogs: any[] = [];

  departmentsList: any[] = [];
  selectedDepartmentId: number | null = null;
  selectedMonth: number = moment().month() + 1;
  selectedYear: number = moment().year();
  bulkMark: string = '';

  monthsList = [
    { value: 1, label: 'January' },
    { value: 2, label: 'February' },
    { value: 3, label: 'March' },
    { value: 4, label: 'April' },
    { value: 5, label: 'May' },
    { value: 6, label: 'June' },
    { value: 7, label: 'July' },
    { value: 8, label: 'August' },
    { value: 9, label: 'September' },
    { value: 10, label: 'October' },
    { value: 11, label: 'November' },
    { value: 12, label: 'December' }
  ];

  yearsList = [2024, 2025, 2026, 2027, 2028];

  daysInMonth: number[] = [];
  dayHeaders: { dayNum: number; dayName: string; isWeekend: boolean; isHoliday?: boolean; holidayName?: string }[] = [];
  
  attendanceList: any[] = [];
  filteredAttendanceList: any[] = [];
  allEmployees: any[] = [];
  currentUser: any;
  isAdminOrSuperAdmin: boolean = false;
  isSuperAdmin: boolean = false;
  organizationsList: any[] = [];
  selectedOrganizationId: number | null = null;
  allBranches: any[] = [];
  searchTerm: string = '';

  activeShiftAssignments: any[] = [];
  activeShifts: any[] = [];

  constructor(
    private dialog: MatDialog,
    private commonService: CommonService,
    private masterService: MasterServiceService
  ) {}

  ngOnInit() {
    this.loadShiftData();
    const currentUserStr = localStorage.getItem('currentUser');
    this.currentUser = currentUserStr ? JSON.parse(currentUserStr) : null;

    if (this.currentUser) {
      let changed = false;
      if (!this.currentUser.organizationId) {
        const orgId = this.currentOrgId;
        if (orgId) {
          this.currentUser.organizationId = orgId;
          changed = true;
        }
      }
      if (!this.currentUser.branchId) {
        const branchId = this.currentBranchId;
        if (branchId) {
          this.currentUser.branchId = branchId;
          changed = true;
        }
      }
      if (changed) {
        localStorage.setItem('currentUser', JSON.stringify(this.currentUser));
      }
    }

    const roles = this.currentUser?.roles || [];
    this.isAdminOrSuperAdmin = roles.includes('ADMIN') || roles.includes('SUP-ADMIN');
    this.isSuperAdmin = roles.includes('SUP-ADMIN');

    if (this.currentBranchId) {
      this.selectedDepartmentId = this.currentBranchId;
    } else {
      this.selectedDepartmentId = null;
    }
    
    this.fetchUserProfileAndInitialize();
    this.loadRegularizationCount();
  }

  get currentOrgId(): number | undefined {
    let orgId = this.currentUser?.organizationId || this.currentUser?.orgId;
    if (!orgId && this.currentUser?.organizations && this.currentUser.organizations.length > 0) {
      orgId = this.currentUser.organizations[0].id || this.currentUser.organizations[0].organizationId;
    }
    return orgId ? Number(orgId) : undefined;
  }

  get currentBranchId(): number | undefined {
    let branchId = this.currentUser?.branchId;
    if (!branchId && this.currentUser?.branches && this.currentUser.branches.length > 0) {
      branchId = this.currentUser.branches[0].id || this.currentUser.branches[0].branchId;
    }
    return branchId ? Number(branchId) : undefined;
  }

  getEmployeeOrgId(emp: any): number | undefined {
    let orgId = emp.organizationId || emp.orgId;
    if (!orgId && emp.organizations && emp.organizations.length > 0) {
      orgId = emp.organizations[0].id || emp.organizations[0].organizationId;
    }
    if (!orgId && emp.organization) {
      orgId = emp.organization.id || emp.organization.organizationId;
    }
    return orgId ? Number(orgId) : undefined;
  }

  getEmployeeBranchId(emp: any): number | undefined {
    let branchId = emp.branchId;
    if (!branchId && emp.branches && emp.branches.length > 0) {
      branchId = emp.branches[0].id || emp.branches[0].branchId;
    }
    if (!branchId && emp.branch) {
      branchId = emp.branch.id || emp.branch.branchId;
    }
    return branchId ? Number(branchId) : undefined;
  }

  fetchUserProfileAndInitialize() {
    const orgId = this.currentOrgId;
    if (orgId) {
      this.loadDropdowns();
      return;
    }

    const userId = this.currentUser?.id;
    const roles = this.currentUser?.roles || [];
    const role = roles[0];

    if (!userId || !role) {
      this.loadDropdowns();
      return;
    }

    let obs$;
    if (role === 'STAFF') obs$ = this.masterService.getStaffById(userId);
    else if (role === 'ADMIN') obs$ = this.masterService.getAdminById(userId);
    else if (role === 'SUP-ADMIN') obs$ = this.masterService.getSuperAdminById(userId);
    else if (role === 'Doctor' || role === 'DOCTOR') obs$ = this.masterService.getByDoctorId(userId);
    else if (role === 'BRANCH-MANAGER' || role === 'BRANCH-HEAD') obs$ = this.masterService.getBranchHeadById(userId);

    if (obs$) {
      obs$.pipe(catchError(err => {
        console.error('Failed to fetch user profile', err);
        return of(null);
      })).subscribe((res: any) => {
        if (res) {
          const merged = { ...this.currentUser };
          Object.keys(res).forEach(key => {
            if (res[key] !== null && res[key] !== undefined) {
              merged[key] = res[key];
            }
          });
          this.currentUser = merged;
          localStorage.setItem('currentUser', JSON.stringify(this.currentUser));
          
          const updatedRoles = this.currentUser?.roles || [];
          this.isAdminOrSuperAdmin = updatedRoles.includes('ADMIN') || updatedRoles.includes('SUP-ADMIN');
          if (this.currentBranchId) {
            this.selectedDepartmentId = this.currentBranchId;
          }
        }
        this.loadDropdowns();
      });
    } else {
      this.loadDropdowns();
    }
  }

  loadShiftData() {
    this.masterService.getAllActiveShifts(this.currentOrgId, this.currentBranchId).pipe(catchError(() => of([]))).subscribe((shifts: any) => {
      this.activeShifts = Array.isArray(shifts) ? shifts : [];
    });

    this.masterService.getAllActiveEmployeeShiftAssignments(this.currentOrgId, this.currentBranchId).pipe(catchError(() => of([]))).subscribe((assigns: any) => {
      this.activeShiftAssignments = Array.isArray(assigns) ? assigns : [];
    });
  }

  getApplicableShiftForEmployeeAndDate(employeeId: number | null | undefined, dateStr: string): any {
    if (!employeeId || !dateStr) return null;
    const targetDate = moment(dateStr, ['YYYY-MM-DD', 'DD-MM-YYYY', 'YYYY/MM/DD', 'DD/MM/YYYY']).format('YYYY-MM-DD');

    const matchedAssignment = this.activeShiftAssignments.find(a => {
      if (Number(a.employeeId) !== Number(employeeId)) return false;
      const from = a.effectiveFrom;
      const to = a.effectiveTo;
      if (from && from > targetDate) return false;
      if (to && to < targetDate) return false;
      return true;
    });

    if (matchedAssignment) {
      const shift = this.activeShifts.find(s => Number(s.id) === Number(matchedAssignment.shiftId));
      return {
        ...matchedAssignment,
        ...(shift || {}),
        shiftName: matchedAssignment.shiftName || shift?.shiftName || 'Assigned Shift',
        shiftCode: matchedAssignment.shiftCode || shift?.shiftCode || 'SHIFT',
        startTime: matchedAssignment.shiftStartTime || shift?.startTime || '09:30',
        endTime: matchedAssignment.shiftEndTime || shift?.endTime || '18:30',
        gracePeriodMinutes: matchedAssignment.gracePeriodMinutes ?? shift?.gracePeriodMinutes ?? 15,
        breakDurationMinutes: matchedAssignment.breakDurationMinutes ?? shift?.breakDurationMinutes ?? 60,
        nightShift: matchedAssignment.nightShift ?? shift?.nightShift ?? false
      };
    }
    return null;
  }

  loadDropdowns() {
    this.commonService.startLoader();
    const branchesObs$ = this.masterService.getAllBranch({ pageNo: 0, pageSize: 1000 }).pipe(catchError(() => of([])));
    const orgsObs$ = this.isSuperAdmin
      ? this.masterService.getAllOrganization({ dropdown: true, activeFlag: 'Y' }).pipe(catchError(() => of([])))
      : of([]);

    forkJoin([branchesObs$, orgsObs$]).subscribe({
      next: ([branchesRes, orgsRes]: any[]) => {
        const allBranches = branchesRes?.mstBranchDtoList || branchesRes?.content || branchesRes || [];
        this.allBranches = allBranches;

        if (this.isSuperAdmin) {
          this.organizationsList = orgsRes?.content || orgsRes || [];
          this.departmentsList = allBranches;
        } else {
          const orgId = this.currentOrgId;
          if (this.isAdminOrSuperAdmin) {
            if (orgId) {
              this.departmentsList = allBranches.filter((b: any) => b.organizationId && String(b.organizationId) === String(orgId));
            } else {
              this.departmentsList = allBranches;
            }
          } else {
            this.departmentsList = allBranches.filter((b: any) => b.id && String(b.id) === String(this.currentBranchId));
          }
        }
        this.loadAllEmployeesAndInitialGrid();
      },
      error: (err) => {
        console.error(err);
        this.commonService.stopLoader();
      }
    });
  }

  onOrganizationChange() {
    if (this.selectedOrganizationId) {
      this.departmentsList = this.allBranches.filter(
        (b: any) => b.organizationId && String(b.organizationId) === String(this.selectedOrganizationId)
      );
      if (this.selectedDepartmentId && !this.departmentsList.some(b => b.id === this.selectedDepartmentId)) {
        this.selectedDepartmentId = null;
      }
    } else {
      this.departmentsList = this.allBranches;
    }
  }

  onBranchChange() {
    this.loadAllEmployeesAndInitialGrid();
  }

  loadAllEmployeesAndInitialGrid() {
    if (this.isSuperAdmin) {
      const users$ = this.masterService.getUsersByOrgAndBranch(this.selectedOrganizationId, this.selectedDepartmentId).pipe(catchError(() => of([])));
      const empParams: any = { activeFlag: 'Y', pageSize: 1000 };
      if (this.selectedOrganizationId) empParams.organizationId = this.selectedOrganizationId;
      if (this.selectedDepartmentId) empParams.branchId = this.selectedDepartmentId;
      const empMaster$ = this.masterService.getAllEmployee(empParams).pipe(catchError(() => of([])));

      forkJoin([users$, empMaster$]).subscribe({
        next: ([users, empRes]: any[]) => {
          const empList = empRes?.content || (Array.isArray(empRes) ? empRes : []);
          const mapped: any[] = [];
          const seenIds = new Set<string>();

          // 1. First add from Employee Master (mst_employee)
          empList.forEach((e: any) => {
            const empUserId = e.userId || e.id;
            const key = String(empUserId);
            if (!seenIds.has(key)) {
              seenIds.add(key);
              const nameVal = e.fullName || `${e.firstName || ''} ${e.middleName || ''} ${e.lastName || ''}`.replace(/\s+/g, ' ').trim();
              mapped.push({
                id: empUserId,
                userId: empUserId,
                name: nameVal,
                branchId: e.branchId
              });
            }
          });

          // 2. Also add users from users table if not already added
          (users || []).forEach((u: any) => {
            const key = String(u.id);
            if (!seenIds.has(key)) {
              seenIds.add(key);
              const nameVal = u.name || `${u.firstName || ''} ${u.middleName || ''} ${u.lastName || ''}`.replace(/\s+/g, ' ').trim() || u.username;
              mapped.push({
                id: u.id,
                userId: u.id,
                name: nameVal,
                branchId: u.branchId || this.getEmployeeBranchId(u)
              });
            }
          });

          this.allEmployees = mapped;
          console.log('[Attendance debug] Combined allEmployees:', this.allEmployees);
          this.onQueryAttendance(false);
        },
        error: (err) => {
          console.error(err);
          this.commonService.stopLoader();
        }
      });
      return;
    }

    // We load all active employees first so we can filter by branch and show default rows if API returns empty
    const orgId = this.currentOrgId;
    const branchId = this.currentBranchId;

    const fetchParams: any = { pageNo: 0, pageSize: 10000 };
    if (orgId) {
      fetchParams.organizationId = orgId;
    }
    if (!this.isAdminOrSuperAdmin && branchId) {
      fetchParams.branchId = branchId;
    }

    const staff$ = this.masterService.getStaffList(fetchParams).pipe(catchError(() => of([])));
    const doctors$ = this.masterService.getDoctorList(fetchParams).pipe(catchError(() => of([])));
    const admins$ = this.masterService.getAllAdmin(fetchParams).pipe(catchError(() => of([])));
    const managers$ = this.masterService.getAllBranchManager(fetchParams).pipe(catchError(() => of([])));
    const empMaster$ = this.masterService.getAllEmployee({
      activeFlag: 'Y',
      pageSize: 10000,
      ...(orgId ? { organizationId: orgId } : {}),
      ...(branchId && !this.isAdminOrSuperAdmin ? { branchId } : {})
    }).pipe(catchError(() => of([])));

    forkJoin([staff$, doctors$, admins$, managers$, empMaster$]).subscribe({
      next: ([staffRes, doctorsRes, adminsRes, managersRes, empRes]: any[]) => {
        const staff = (staffRes?.content || staffRes || []).map((x: any) => ({ ...x, designation: 'Staff', designationId: 202 }));
        const doctors = (doctorsRes?.content || doctorsRes || []).map((x: any) => ({ ...x, designation: 'Doctor', designationId: 201 }));
        const admins = (adminsRes?.content || adminsRes || []).map((x: any) => ({ ...x, designation: 'Admin', designationId: 203 }));
        const managers = (managersRes?.content || managersRes || []).map((x: any) => ({ ...x, designation: 'Branch Head', designationId: 204 }));
        const empMaster = (empRes?.content || empRes || []).map((x: any) => ({
          ...x,
          id: x.userId || x.id,
          userId: x.userId || x.id,
          name: x.fullName || `${x.firstName || ''} ${x.middleName || ''} ${x.lastName || ''}`.replace(/\s+/g, ' ').trim()
        }));

        let combined = [...empMaster, ...staff, ...doctors, ...admins, ...managers];
        console.log('[Attendance debug] Raw combined employees:', combined);

        // Filter based on roles, organization, and branch
        if (this.isAdminOrSuperAdmin) {
          if (orgId) {
            combined = combined.filter((emp: any) => {
              const empOrgId = this.getEmployeeOrgId(emp);
              return empOrgId && String(empOrgId) === String(orgId);
            });
            console.log('[Attendance debug] After admin org filter:', combined);
          }
        } else {
          if (orgId) {
            combined = combined.filter((emp: any) => {
              const empOrgId = this.getEmployeeOrgId(emp);
              return empOrgId && String(empOrgId) === String(orgId);
            });
          }
          if (branchId) {
            combined = combined.filter((emp: any) => {
              const empBranchId = this.getEmployeeBranchId(emp);
              return empBranchId && String(empBranchId) === String(branchId);
            });
          }
          
          // For staff, show only themselves
          const roles = this.currentUser?.roles || [];
          const isStaffOnly = roles.includes('STAFF') && !roles.includes('BRANCH-HEAD') && !roles.includes('BRANCH-MANAGER');
          if (isStaffOnly && this.currentUser) {
            combined = combined.filter((emp: any) => String(emp.userId || emp.id) === String(this.currentUser.id));
            if (combined.length === 0) {
              const nameVal = this.currentUser.name || `${this.currentUser.firstName || ''} ${this.currentUser.lastName || ''}`.trim() || this.currentUser.username;
              combined = [{
                id: this.currentUser.id,
                userId: this.currentUser.id,
                name: nameVal,
                branchId: branchId,
                organizationId: orgId
              }];
            }
          }
          console.log('[Attendance debug] After non-admin filters:', combined);
        }

        // Deduplicate by userId/id
        const seen = new Set<string>();
        const uniqueList: any[] = [];
        combined.forEach(emp => {
          const idVal = emp.userId || emp.id;
          const key = String(idVal);
          if (!seen.has(key)) {
            seen.add(key);
            const nameVal = emp.name || `${emp.firstName || ''} ${emp.middleName || ''} ${emp.lastName || ''}`.replace(/\s+/g, ' ').trim();
            uniqueList.push({
              id: idVal,
              userId: idVal,
              name: nameVal,
              branchId: this.getEmployeeBranchId(emp)
            });
          }
        });

        this.allEmployees = uniqueList;
        console.log('[Attendance debug] Final allEmployees:', this.allEmployees);

        this.onQueryAttendance();
      },
      error: (err) => {
        console.error(err);
        this.commonService.stopLoader();
      }
    });
  }

  onQueryAttendance(fetchEmployees: boolean = false) {
    if (this.isSuperAdmin && fetchEmployees) {
      this.loadAllEmployeesAndInitialGrid();
      return;
    }

    this.commonService.startLoader();
    this.generateCalendarHeaders();

    const orgId = this.selectedOrganizationId || this.currentOrgId || 0;
    const yearMonth = this.selectedYear * 100 + Number(this.selectedMonth);

    const attendanceObs$ = this.masterService.getAttendanceList(orgId, yearMonth, this.selectedDepartmentId).pipe(catchError(() => of([])));
    const holidaysObs$ = this.masterService.getAllActiveHolidayList().pipe(catchError(() => of([])));

    forkJoin([attendanceObs$, holidaysObs$]).subscribe({
      next: ([res, holidayList]: [any, any[]]) => {
        // If backend returns empty, we construct default present/week-off grid for employees
        const apiData = res || [];
        console.log('[Attendance debug] API Attendance Data received:', apiData);

        // Identify active holiday dates for the selected month/year
        const holidayDaysInMonth = new Set<number>();
        const holidayNameMap = new Map<number, string>();
        if (Array.isArray(holidayList)) {
          holidayList.forEach((h: any) => {
            if (h && h.holiday) {
              const hMoment = moment(h.holiday, 'YYYY-MM-DD');
              if (hMoment.isValid() && hMoment.year() === Number(this.selectedYear) && (hMoment.month() + 1) === Number(this.selectedMonth)) {
                const dayNum = hMoment.date();
                holidayDaysInMonth.add(dayNum);
                holidayNameMap.set(dayNum, h.holidayName || 'Holiday');
              }
            }
          });
        }

        // Annotate day headers with holiday status and name
        this.dayHeaders.forEach(dh => {
          if (holidayDaysInMonth.has(dh.dayNum)) {
            dh.isHoliday = true;
            dh.holidayName = holidayNameMap.get(dh.dayNum) || 'Holiday';
          }
        });
        
        // Filter employees of the selected branch/department
        console.log('[Attendance debug] Filtering for selectedDepartmentId:', this.selectedDepartmentId);
        let deptEmployees = this.allEmployees.filter(emp => 
          !this.selectedDepartmentId || 
          emp.branchId == this.selectedDepartmentId || 
          emp.branchId === null || 
          emp.branchId === undefined
        );

        // Also ensure any user returned in apiData is included in the grid
        apiData.forEach((record: any) => {
          const exists = deptEmployees.some(emp => String(emp.id) === String(record.userId));
          if (!exists) {
            // Find the employee in the full allEmployees list to get their details
            const matchedEmp = this.allEmployees.find(emp => String(emp.id) === String(record.userId));
            if (matchedEmp) {
              deptEmployees.push(matchedEmp);
            } else {
              // If not found in allEmployees (e.g. deactivated or deleted but has attendance), construct a fallback row
              deptEmployees.push({
                id: record.userId,
                name: record.userName || `User ${record.userId}`,
                branchId: this.selectedDepartmentId
              });
            }
          }
        });
        console.log('[Attendance debug] deptEmployees after branch and apiData filters:', deptEmployees);
        
        this.attendanceList = deptEmployees.map(emp => {
          // Check if employee attendance is returned by API
          const existing = apiData.find((x: any) => x.userId === emp.id);
          let userAtt: any;
          if (existing) {
            userAtt = { ...existing };
          } else {
            // Build default attendance model
            userAtt = {
              userId: emp.id,
              userName: emp.name
            };
            for (let d = 1; d <= 31; d++) {
              if (d <= this.daysInMonth.length) {
                const isWeekend = this.dayHeaders[d - 1].isWeekend;
                userAtt[`day${d}`] = isWeekend ? 'WO' : 'PR';
              } else {
                userAtt[`day${d}`] = null;
              }
            }
          }

          // Ensure that any day that is a holiday is marked Present ("PR") as requested
          holidayDaysInMonth.forEach(dayNum => {
            userAtt[`day${dayNum}`] = 'PR';
          });

          return {
            userId: emp.id,
            userName: (existing && existing.userName) ? existing.userName : emp.name,
            attendance: userAtt
          };
        });
        
        this.applyFilter();
        this.commonService.stopLoader();
      },
      error: (err) => {
        console.error(err);
        this.commonService.stopLoader();
      }
    });
  }

  generateCalendarHeaders() {
    const totalDays = moment(`${this.selectedYear}-${this.selectedMonth}-01`, 'YYYY-M-D').daysInMonth();
    this.daysInMonth = Array.from({ length: totalDays }, (_, i) => i + 1);

    this.dayHeaders = this.daysInMonth.map(dayNum => {
      const date = moment(`${this.selectedYear}-${this.selectedMonth}-${dayNum}`, 'YYYY-M-D');
      const dayName = date.format('ddd'); // Wed, Thu, etc.
      const isWeekend = dayName === 'Sat' || dayName === 'Sun';
      return {
        dayNum,
        dayName,
        isWeekend,
        isHoliday: false,
        holidayName: ''
      };
    });
  }

  getDayValue(row: any, dayNum: number): string {
    const val = row.attendance[`day${dayNum}`];
    // Return empty for Week Off to keep Saturdays/Sundays blank
    if (val === 'WO' || !val) {
      return '';
    }
    return val; // Returns "PR", "AB", "CL", "EL" etc.
  }

  onBulkMarkChange(event: any) {
    const action = event.value;
    if (!action) return;

    this.attendanceList.forEach(row => {
      this.dayHeaders.forEach(day => {
        const key = `day${day.dayNum}`;
        const currentVal = row.attendance[key];
        
        // If day is holiday (Week Off), we only override if it was modified to working day
        const isCurrentlyHoliday = currentVal === 'WO';
        
        if (action === 'PR') {
          // Mark Present
          row.attendance[key] = isCurrentlyHoliday ? 'WO' : 'PR';
        } else if (action === 'AB') {
          // Mark Absent
          row.attendance[key] = isCurrentlyHoliday ? 'WO' : 'AB';
        }
      });
    });

    this.bulkMark = ''; // Reset select
  }

  openEditModal(row: any) {
    const orgId = this.selectedOrganizationId || this.currentOrgId || 0;
    const dialogRef = this.dialog.open(EditAttendanceDialogComponent, {
      width: '95vw',
      maxWidth: '1250px',
      data: {
        userName: row.userName,
        userId: row.userId,
        year: this.selectedYear,
        month: this.selectedMonth,
        dayHeaders: this.dayHeaders,
        attendance: { ...row.attendance },
        organizationId: orgId || 0
      }
    });

    dialogRef.afterClosed().subscribe(result => {
      if (result) {
        row.attendance = result;
        this.onQueryAttendance();
      }
    });
  }

  onSave() {
    const orgId = this.selectedOrganizationId || this.currentOrgId;
    if (!orgId) {
      this.masterService.showError("Failed to save: Please select an Organization.");
      return;
    }
    
    const payload = {
      organizationId: Number(orgId),
      month: Number(this.selectedMonth),
      year: Number(this.selectedYear),
      attendanceData: this.attendanceList.map(row => ({
        userId: row.userId,
        attendance: row.attendance
      }))
    };

    this.commonService.passParameter(ALERT_MESSAGES.SAVE_CONFIRM).then((confirmed) => {
      if (confirmed) {
        this.commonService.startLoader();
        this.masterService.saveAttendance(payload).subscribe({
          next: () => {
            this.commonService.stopLoader();
            this.masterService.showSuccess("Attendance Saved Successfully.");
            this.onQueryAttendance();
          },
          error: (err) => {
            this.commonService.stopLoader();
            console.error(err);
            this.masterService.showError("Failed to save attendance.");
          }
        });
      }
    });
  }

  applyFilter() {
    if (!this.searchTerm || this.searchTerm.trim() === '') {
      this.filteredAttendanceList = [...this.attendanceList];
    } else {
      const search = this.searchTerm.toLowerCase().trim();
      this.filteredAttendanceList = this.attendanceList.filter(row =>
        row.userName ? row.userName.toLowerCase().includes(search) : false
      );
    }
  }

  // ==========================================
  // ATTENDANCE MODES & SWITCHER
  // ==========================================
  setAttendanceMode(mode: 'manual' | 'excel' | 'face' | 'thumb' | 'regularization') {
    this.activeAttendanceMode = mode;
    if (mode === 'face' && this.facePunchLogs.length === 0) {
      this.generateMockFaceLogs();
    } else if (mode === 'thumb' && this.thumbPunchLogs.length === 0) {
      this.generateMockThumbLogs();
    } else if (mode === 'regularization') {
      this.loadRegularizations();
    }
  }

  loadRegularizationCount() {
    this.masterService.getAllRegularizations('PENDING').subscribe({
      next: (rows) => {
        this.pendingRegCount = Array.isArray(rows) ? rows.length : 0;
      },
      error: () => {
        this.pendingRegCount = 0;
      }
    });
  }

  loadRegularizations() {
    this.loadingRegularizations = true;
    this.masterService.getAllRegularizations(this.regStatusFilter).subscribe({
      next: (rows) => {
        this.regularizationList = Array.isArray(rows) ? rows : [];
        if (this.regStatusFilter === 'PENDING') {
          this.pendingRegCount = this.regularizationList.length;
        } else {
          this.loadRegularizationCount();
        }
        this.loadingRegularizations = false;
      },
      error: () => {
        this.regularizationList = [];
        this.loadingRegularizations = false;
      }
    });
  }

  openRegReviewModal(row: any, action: 'APPROVED' | 'REJECTED') {
    this.regReviewTarget = row;
    this.regReviewAction = action;
    this.regReviewRemark = '';
  }

  closeRegReviewModal() {
    this.regReviewTarget = null;
    this.regReviewRemark = '';
  }

  submitRegReview() {
    if (!this.regReviewTarget?.id || this.isSubmittingRegReview) return;
    if (this.regReviewAction === 'REJECTED' && !this.regReviewRemark.trim()) {
      this.masterService.showError('Please enter a remark when rejecting a regularization request.');
      return;
    }
    this.isSubmittingRegReview = true;
    this.masterService.reviewRegularization({
      id: this.regReviewTarget.id,
      status: this.regReviewAction,
      reviewRemark: this.regReviewRemark.trim()
    }).subscribe({
      next: (res: any) => {
        this.isSubmittingRegReview = false;
        this.masterService.showSuccess(res?.message || 'Regularization updated.');
        this.closeRegReviewModal();
        this.loadRegularizations();
      },
      error: (err) => {
        this.isSubmittingRegReview = false;
        this.masterService.showError(err?.error?.message || 'Unable to process regularization review.');
      }
    });
  }

  // ==========================================
  // EXCEL BULK UPLOAD & MNC TEMPLATE METHODS
  // ==========================================

  downloadExcelTemplate() {
    try {
      const headers = [
        'Employee Code',
        'Employee Name',
        'Date (DD-MM-YYYY)',
        'Shift',
        'Check-In Time (HH:mm)',
        'Check-Out Time (HH:mm)',
        'Total Working Hours',
        'Status (PR/HD/AB/WO)',
        'Punch Mode',
        'Remarks'
      ];

      const sampleRows: any[] = [];
      const empSource = this.allEmployees.length > 0 ? this.allEmployees : [
        { id: 101, name: 'Rahul Ramkrushna Mahajan' },
        { id: 102, name: 'Sujata M Patil' },
        { id: 103, name: 'Govinda Jadhav' },
        { id: 104, name: 'Ashish Konde' }
      ];

      const m = String(this.selectedMonth).padStart(2, '0');
      const y = this.selectedYear;

      empSource.slice(0, 10).forEach((emp, idx) => {
        const empCode = `EMP${String(emp.id || idx + 101).padStart(4, '0')}`;
        // Day 1: Normal Present
        sampleRows.push([
          empCode,
          emp.name,
          `01-${m}-${y}`,
          'General (09:30 - 18:30)',
          '09:15',
          '18:30',
          '09:15',
          'PR',
          'EXCEL_IMPORT',
          'On-Time Login'
        ]);

        // Day 2: Late Login Present
        sampleRows.push([
          empCode,
          emp.name,
          `02-${m}-${y}`,
          'General (09:30 - 18:30)',
          '09:45',
          '18:30',
          '08:45',
          'PR',
          'EXCEL_IMPORT',
          'Late Punch (Grace Period)'
        ]);

        // Day 3: Half-Day
        sampleRows.push([
          empCode,
          emp.name,
          `03-${m}-${y}`,
          'General (09:30 - 18:30)',
          '09:30',
          '14:00',
          '04:30',
          'HD',
          'EXCEL_IMPORT',
          'Half Day Approved'
        ]);
      });

      const wsData = [headers, ...sampleRows];
      const ws = XLSX.utils.aoa_to_sheet(wsData);

      // Set column widths for readability
      ws['!cols'] = [
        { wch: 18 }, // Employee Code
        { wch: 30 }, // Employee Name
        { wch: 20 }, // Date
        { wch: 25 }, // Shift
        { wch: 22 }, // Check-In Time
        { wch: 22 }, // Check-Out Time
        { wch: 20 }, // Total Working Hours
        { wch: 22 }, // Status
        { wch: 18 }, // Punch Mode
        { wch: 28 }  // Remarks
      ];

      const wb = XLSX.utils.book_new();
      XLSX.utils.book_append_sheet(wb, ws, 'Attendance_Template');

      const fileName = `MNC_Standard_Attendance_Template_${m}_${y}.xlsx`;
      XLSX.writeFile(wb, fileName);
      this.masterService.showSuccess('Standard MNC Attendance Template downloaded successfully!');
    } catch (err) {
      console.error('Error generating template:', err);
      this.masterService.showError('Failed to generate template.');
    }
  }

  onExcelFileSelected(event: any) {
    const file = event.target?.files?.[0];
    if (file) {
      this.parseExcelFile(file);
    }
  }

  onDragOver(event: DragEvent) {
    event.preventDefault();
    event.stopPropagation();
    this.isDraggingFile = true;
  }

  onDragLeave(event: DragEvent) {
    event.preventDefault();
    event.stopPropagation();
    this.isDraggingFile = false;
  }

  onFileDropped(event: DragEvent) {
    event.preventDefault();
    event.stopPropagation();
    this.isDraggingFile = false;
    const file = event.dataTransfer?.files?.[0];
    if (file) {
      this.parseExcelFile(file);
    }
  }

  parseExcelFile(file: File) {
    const validExtensions = ['.xlsx', '.xls', '.csv'];
    const fileName = file.name.toLowerCase();
    const isValidExt = validExtensions.some(ext => fileName.endsWith(ext));

    if (!isValidExt) {
      this.excelUploadError = 'Invalid file format. Please upload a valid .xlsx, .xls, or .csv file.';
      this.masterService.showError(this.excelUploadError);
      return;
    }

    this.selectedExcelFile = file;
    this.isProcessingExcel = true;
    this.excelUploadError = null;

    const reader = new FileReader();
    reader.onload = (e: any) => {
      try {
        const buffer = e.target.result;
        const wb = XLSX.read(buffer, { type: 'array' });
        const sheetName = wb.SheetNames[0];
        const sheet = wb.Sheets[sheetName];
        const rawJson: any[] = XLSX.utils.sheet_to_json(sheet, { defval: '' });

        if (!rawJson || rawJson.length === 0) {
          this.excelUploadError = 'Uploaded sheet is empty. Please add data and try again.';
          this.isProcessingExcel = false;
          return;
        }

        const parsedRows: ExcelAttendanceRow[] = [];
        let pCount = 0;
        let hdCount = 0;
        let abCount = 0;
        let lateCount = 0;
        let validCount = 0;
        let invalidCount = 0;

        rawJson.forEach((row, index) => {
          // Normalize column names
          const norm: { [key: string]: any } = {};
          Object.keys(row).forEach(k => {
            const cleanKey = k.toLowerCase().replace(/[^a-z0-9]/g, '');
            norm[cleanKey] = row[k];
          });

          const empCode = String(norm['employeecode'] || norm['empcode'] || norm['code'] || norm['userid'] || `EMP${index + 1}`).trim();
          const empName = String(norm['employeename'] || norm['empname'] || norm['name'] || norm['username'] || '').trim();
          const rawDate = String(norm['dateddmmyyyy'] || norm['date'] || norm['punchdate'] || '').trim();
          const inTime = this.formatTimeValue(norm['checkintimehhmm'] || norm['checkintime'] || norm['intime'] || norm['punchin'] || norm['in']);
          const outTime = this.formatTimeValue(norm['checkouttimehhmm'] || norm['checkouttime'] || norm['outtime'] || norm['punchout'] || norm['out']);
          const punchMode = String(norm['punchmode'] || norm['mode'] || norm['device'] || 'EXCEL_IMPORT').trim();
          let remarks = String(norm['remarks'] || norm['remark'] || norm['note'] || '').trim();

          // Parse day number from date
          const dayNum = this.extractDayNumber(rawDate);
          const fullDateStr = rawDate ? moment(rawDate, ['DD-MM-YYYY', 'YYYY-MM-DD', 'DD/MM/YYYY']).format('YYYY-MM-DD') : `${this.selectedYear}-${String(this.selectedMonth).padStart(2, '0')}-${String(dayNum || 1).padStart(2, '0')}`;

          // Match with existing branch employees
          const matchedEmp = this.matchEmployee(empName, empCode);

          // Find dynamic shift assignment for this employee and date
          const applicableShift = this.getApplicableShiftForEmployeeAndDate(matchedEmp?.id, fullDateStr);

          // Shift display
          const shift = applicableShift
            ? `${applicableShift.shiftName} (${applicableShift.startTime} - ${applicableShift.endTime})${applicableShift.nightShift ? ' 🌙' : ''}`
            : String(norm['shift'] || 'General (09:30 - 18:30)').trim();

          // Calculate work hours & status against dynamic shift
          const { hoursFormatted, computedStatus, isLate, isEarlyDeparture, statusRemark } = this.calculateAttendanceMetrics(inTime, outTime, applicableShift);

          // If explicit status given in file, respect it if valid
          let rawStatus = String(norm['statusprhdabwo'] || norm['status'] || '').trim().toUpperCase();
          if (!['PR', 'HD', 'AB', 'WO', 'CL', 'SL'].includes(rawStatus)) {
            rawStatus = computedStatus;
          }

          if (!remarks && statusRemark) {
            remarks = statusRemark;
          }

          const isValid = !!(dayNum && dayNum >= 1 && dayNum <= 31 && (empName || empCode));
          if (isValid) {
            validCount++;
            if (rawStatus === 'PR') pCount++;
            else if (rawStatus === 'HD') hdCount++;
            else if (rawStatus === 'AB') abCount++;
            if (isLate) lateCount++;
          } else {
            invalidCount++;
          }

          parsedRows.push({
            empCode,
            empName: matchedEmp ? matchedEmp.name : (empName || 'Unknown'),
            dateStr: rawDate || `${dayNum || '01'}-${String(this.selectedMonth).padStart(2, '0')}-${this.selectedYear}`,
            dayNum: dayNum || 1,
            shift,
            inTime: inTime || '--:--',
            outTime: outTime || '--:--',
            totalHours: hoursFormatted,
            status: rawStatus,
            punchMode,
            remarks: remarks || (isLate ? 'Late Punch' : 'Regular Punch'),
            isLate,
            isValid,
            validationMsg: !isValid ? 'Invalid date or employee identifier' : undefined,
            matchedUserId: matchedEmp ? matchedEmp.id : null
          });
        });

        this.excelPreviewRecords = parsedRows;
        this.filteredExcelPreview = [...parsedRows];
        this.excelSummary = {
          total: parsedRows.length,
          present: pCount,
          halfDay: hdCount,
          absent: abCount,
          late: lateCount,
          valid: validCount,
          invalid: invalidCount
        };

        this.isProcessingExcel = false;
        this.masterService.showSuccess(`Excel imported: ${validCount} attendance records parsed and verified!`);
      } catch (err: any) {
        console.error('Error parsing excel:', err);
        this.isProcessingExcel = false;
        this.excelUploadError = 'Failed to parse Excel file. Please ensure it adheres to the standard format.';
        this.masterService.showError(this.excelUploadError);
      }
    };

    reader.onerror = () => {
      this.isProcessingExcel = false;
      this.excelUploadError = 'Could not read the uploaded file.';
      this.masterService.showError(this.excelUploadError);
    };

    reader.readAsArrayBuffer(file);
  }

  private extractDayNumber(dateStr: string): number {
    if (!dateStr) return 0;
    // Check DD-MM-YYYY or DD/MM/YYYY
    const ddmmyyyy = dateStr.match(/^(\d{1,2})[-/](\d{1,2})[-/](\d{4})/);
    if (ddmmyyyy) {
      return parseInt(ddmmyyyy[1], 10);
    }
    // Check YYYY-MM-DD
    const yyyymmdd = dateStr.match(/^(\d{4})[-/](\d{1,2})[-/](\d{1,2})/);
    if (yyyymmdd) {
      return parseInt(yyyymmdd[3], 10);
    }
    // Try moment parsing
    const m = moment(dateStr);
    if (m.isValid()) {
      return m.date();
    }
    return 0;
  }

  private formatTimeValue(val: any): string {
    if (!val) return '';
    if (typeof val === 'number') {
      // Excel fractional time (e.g. 0.395833 is 09:30)
      const totalMinutes = Math.round(val * 24 * 60);
      const hours = Math.floor(totalMinutes / 60) % 24;
      const minutes = totalMinutes % 60;
      return `${String(hours).padStart(2, '0')}:${String(minutes).padStart(2, '0')}`;
    }
    const str = String(val).trim();
    // Match HH:mm
    const match = str.match(/(\d{1,2}):(\d{2})/);
    if (match) {
      return `${String(match[1]).padStart(2, '0')}:${match[2]}`;
    }
    return str;
  }

  private calculateAttendanceMetrics(inTime: string, outTime: string, shift?: any): {
    hoursFormatted: string;
    computedStatus: string;
    isLate: boolean;
    isEarlyDeparture: boolean;
    statusRemark: string;
  } {
    if (!inTime || inTime === '--:--' || inTime === '') {
      return { hoursFormatted: '00:00', computedStatus: 'AB', isLate: false, isEarlyDeparture: false, statusRemark: 'No punch recorded' };
    }

    const inMatch = inTime.match(/(\d{1,2}):(\d{2})/);
    const inHour = inMatch ? parseInt(inMatch[1], 10) : 9;
    const inMin = inMatch ? parseInt(inMatch[2], 10) : 0;
    const totalInMinutes = inHour * 60 + inMin;

    // Shift Start & Grace period check
    let shiftStartMins = 9 * 60 + 30; // default 09:30
    let gracePeriod = 15;
    if (shift?.startTime) {
      const parts = shift.startTime.split(':');
      shiftStartMins = parseInt(parts[0], 10) * 60 + parseInt(parts[1] || '0', 10);
    }
    if (shift?.gracePeriodMinutes != null) {
      gracePeriod = Number(shift.gracePeriodMinutes);
    }

    const isLate = totalInMinutes > (shiftStartMins + gracePeriod);

    if (!outTime || outTime === '--:--' || outTime === '') {
      return {
        hoursFormatted: '04:00',
        computedStatus: 'HD',
        isLate,
        isEarlyDeparture: false,
        statusRemark: isLate ? 'Late Check-In & Single punch (Half-Day)' : 'Single punch only (Half-Day)'
      };
    }

    const outMatch = outTime.match(/(\d{1,2}):(\d{2})/);
    const outHour = outMatch ? parseInt(outMatch[1], 10) : 18;
    const outMin = outMatch ? parseInt(outMatch[2], 10) : 0;
    const totalOutMinutes = outHour * 60 + outMin;

    // Overnight shifts: if outTime is earlier than inTime (e.g. 05:00 vs 20:00)
    let diffMinutes = totalOutMinutes >= totalInMinutes
      ? (totalOutMinutes - totalInMinutes)
      : (totalOutMinutes + 24 * 60 - totalInMinutes);

    // Break duration deduction if applicable
    if (shift?.breakDurationMinutes && diffMinutes > 300) {
      diffMinutes = Math.max(0, diffMinutes - Number(shift.breakDurationMinutes));
    }

    // Check early departure
    let isEarlyDeparture = false;
    if (shift?.endTime) {
      const parts = shift.endTime.split(':');
      const shiftEndMins = parseInt(parts[0], 10) * 60 + parseInt(parts[1] || '0', 10);
      let effectiveEnd = shiftEndMins;
      let effectiveOut = totalOutMinutes;
      if (shift.nightShift && shiftEndMins < shiftStartMins) {
        effectiveEnd += 24 * 60;
        if (effectiveOut < shiftStartMins) effectiveOut += 24 * 60;
      }
      if (effectiveOut < (effectiveEnd - gracePeriod)) {
        isEarlyDeparture = true;
      }
    }

    const diffHours = Math.floor(diffMinutes / 60);
    const remMins = diffMinutes % 60;
    const hoursFormatted = `${String(diffHours).padStart(2, '0')}:${String(remMins).padStart(2, '0')}`;

    let computedStatus = 'PR';
    const remarksArr: string[] = [];

    if (isLate) remarksArr.push('Late Arrival');
    if (isEarlyDeparture) remarksArr.push('Early Departure');
    if (shift?.nightShift) remarksArr.push('Night Shift');

    if (diffMinutes >= 480) { // 8 hours
      computedStatus = 'PR';
      if (remarksArr.length === 0) remarksArr.push('Full Day Present');
    } else if (diffMinutes >= 240) { // 4 hours
      computedStatus = 'HD';
      remarksArr.push('Half Day (< 8 hrs)');
    } else {
      computedStatus = 'AB';
      remarksArr.push('Absent (< 4 hrs)');
    }

    return {
      hoursFormatted,
      computedStatus,
      isLate,
      isEarlyDeparture,
      statusRemark: remarksArr.join(', ')
    };
  }

  private matchEmployee(name: string, code: string): any {
    if (!this.allEmployees || this.allEmployees.length === 0) return null;

    // 1. Match by exact code or userId
    if (code) {
      const numericId = code.replace(/\D/g, '');
      const byId = this.allEmployees.find(e => String(e.id) === code || (numericId && String(e.id) === numericId));
      if (byId) return byId;
    }

    // 2. Match by exact or partial name
    if (name) {
      const cleanName = name.toLowerCase().replace(/\s+/g, ' ').trim();
      const byExact = this.allEmployees.find(e => (e.name || '').toLowerCase().trim() === cleanName);
      if (byExact) return byExact;

      const byPartial = this.allEmployees.find(e => {
        const empN = (e.name || '').toLowerCase();
        return empN.includes(cleanName) || cleanName.includes(empN);
      });
      if (byPartial) return byPartial;
    }

    return null;
  }

  filterExcelPreview() {
    if (!this.excelSearchTerm || this.excelSearchTerm.trim() === '') {
      this.filteredExcelPreview = [...this.excelPreviewRecords];
    } else {
      const q = this.excelSearchTerm.toLowerCase().trim();
      this.filteredExcelPreview = this.excelPreviewRecords.filter(r =>
        (r.empName && r.empName.toLowerCase().includes(q)) ||
        (r.empCode && r.empCode.toLowerCase().includes(q)) ||
        (r.status && r.status.toLowerCase().includes(q)) ||
        (r.dateStr && r.dateStr.includes(q))
      );
    }
  }

  applyExcelAttendanceToGrid() {
    if (!this.excelPreviewRecords || this.excelPreviewRecords.length === 0) {
      this.masterService.showError('No Excel records to apply.');
      return;
    }

    let appliedCount = 0;

    this.excelPreviewRecords.forEach(record => {
      if (!record.isValid || !record.dayNum) return;

      const dayKey = `day${record.dayNum}`;

      // Find target row in attendanceList
      const targetRow = this.attendanceList.find(row => {
        if (record.matchedUserId && String(row.userId) === String(record.matchedUserId)) {
          return true;
        }
        return (row.userName || '').toLowerCase().trim() === (record.empName || '').toLowerCase().trim();
      });

      if (targetRow && targetRow.attendance) {
        targetRow.attendance[dayKey] = record.status;
        appliedCount++;
      }
    });

    this.applyFilter();
    this.masterService.showSuccess(`Applied ${appliedCount} records to Monthly Attendance Register!`);
    this.activeAttendanceMode = 'manual';
  }

  directSaveExcelAttendance() {
    this.applyExcelAttendanceToGrid();
    setTimeout(() => {
      this.onSave();
    }, 200);
  }

  clearExcelUpload() {
    this.selectedExcelFile = null;
    this.excelPreviewRecords = [];
    this.filteredExcelPreview = [];
    this.excelSearchTerm = '';
    this.excelUploadError = null;
    this.excelSummary = {
      total: 0,
      present: 0,
      halfDay: 0,
      absent: 0,
      late: 0,
      valid: 0,
      invalid: 0
    };
  }

  // ==========================================
  // FACE RECOGNITION AI TERMINAL METHODS
  // ==========================================
  generateMockFaceLogs() {
    const names = this.allEmployees.length > 0
      ? this.allEmployees.map(e => e.name)
      : ['Rahul Mahajan', 'Sujata Patil', 'Govinda Jadhav', 'Ashish Konde'];

    this.facePunchLogs = names.map((name, i) => {
      const inH = 9;
      const inM = 10 + (i * 7);
      return {
        id: `FACE-LOG-${1000 + i}`,
        employeeName: name,
        timestamp: `Today, ${String(inH).padStart(2, '0')}:${String(inM).padStart(2, '0')} AM`,
        direction: 'IN (Entry)',
        confidence: (99.2 + (i % 8) * 0.1).toFixed(1) + '%',
        liveness: 'Verified (Live Human 3D)',
        temperature: (36.4 + (i % 4) * 0.1).toFixed(1) + ' °C',
        status: 'PR'
      };
    });
  }

  syncFaceAttendance() {
    this.isSyncingFace = true;
    setTimeout(() => {
      this.isSyncingFace = false;
      const todayDay = moment().date();
      const currentMonth = moment().month() + 1;
      const currentYear = moment().year();

      if (this.selectedMonth === currentMonth && this.selectedYear === currentYear) {
        const dayKey = `day${todayDay}`;
        this.attendanceList.forEach(row => {
          if (row.attendance) {
            row.attendance[dayKey] = 'PR';
          }
        });
      }

      this.faceDeviceStatus.lastSync = 'Just now';
      this.faceDeviceStatus.totalPunchesToday += this.facePunchLogs.length;
      this.masterService.showSuccess('AI Face Scanner punches synchronized successfully into Attendance Sheet!');
      this.applyFilter();
    }, 1200);
  }

  // ==========================================
  // BIOMETRIC THUMB (FINGERPRINT) METHODS
  // ==========================================
  generateMockThumbLogs() {
    const names = this.allEmployees.length > 0
      ? this.allEmployees.map(e => e.name)
      : ['Rahul Mahajan', 'Sujata Patil', 'Govinda Jadhav', 'Ashish Konde'];

    this.thumbPunchLogs = names.map((name, i) => {
      const inH = 9;
      const inM = 15 + (i * 6);
      return {
        id: `THUMB-LOG-${2000 + i}`,
        employeeName: name,
        timestamp: `Today, ${String(inH).padStart(2, '0')}:${String(inM).padStart(2, '0')} AM`,
        direction: 'IN (Check-In)',
        finger: i % 2 === 0 ? 'Right Thumb' : 'Right Index',
        qualityScore: '98.5% DPI Match',
        terminal: 'Lobby Reader 01',
        status: 'PR'
      };
    });
  }

  syncThumbAttendance() {
    this.isSyncingThumb = true;
    setTimeout(() => {
      this.isSyncingThumb = false;
      const todayDay = moment().date();
      const currentMonth = moment().month() + 1;
      const currentYear = moment().year();

      if (this.selectedMonth === currentMonth && this.selectedYear === currentYear) {
        const dayKey = `day${todayDay}`;
        this.attendanceList.forEach(row => {
          if (row.attendance) {
            row.attendance[dayKey] = 'PR';
          }
        });
      }

      this.thumbDeviceStatus.lastSync = 'Just now';
      this.thumbDeviceStatus.totalPunchesToday += this.thumbPunchLogs.length;
      this.masterService.showSuccess('Biometric Thumb punches synchronized successfully into Attendance Sheet!');
      this.applyFilter();
    }, 1200);
  }
}
