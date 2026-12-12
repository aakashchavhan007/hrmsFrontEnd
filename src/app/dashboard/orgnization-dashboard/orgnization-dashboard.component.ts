import { Component, ViewChild, OnInit, Input, ChangeDetectorRef } from '@angular/core';
import {
  ChartComponent,
  ApexAxisChartSeries,
  ApexChart,
  ApexXAxis,
  ApexDataLabels,
  ApexStroke,
  ApexMarkers,
  ApexYAxis,
  ApexGrid,
  ApexTitleSubtitle,
  ApexPlotOptions,
  ApexTooltip,
  ApexLegend,
  NgApexchartsModule,
  ApexNonAxisChartSeries,
  ApexResponsive
} from 'ng-apexcharts';
import { MatButtonModule } from '@angular/material/button';
import { MatCardModule } from '@angular/material/card';
import { SharedModule } from 'app/_shared/shared.module';
import { MasterServiceService } from 'app/masters/_service/master-service.service';
import { CommonService } from 'app/_services/common.service';

export type LineChartOptions = {
  series: ApexAxisChartSeries;
  chart: ApexChart;
  xaxis: ApexXAxis;
  stroke: ApexStroke;
  dataLabels: ApexDataLabels;
  markers: ApexMarkers;
  colors: string[];
  yaxis: ApexYAxis;
  grid: ApexGrid;
  legend: ApexLegend;
  title: ApexTitleSubtitle;
  tooltip: ApexTooltip;
};

export type PieDonutChartOptions = {
  series: ApexNonAxisChartSeries;
  chart: ApexChart;
  labels: string[];
  colors: string[];
  stroke?: ApexStroke;
  plotOptions: ApexPlotOptions;
  legend: ApexLegend;
  dataLabels: ApexDataLabels;
  tooltip: ApexTooltip;
  responsive: ApexResponsive[];
  grid: ApexGrid;
};

export interface HrmsStats {
  totalEmployees: number;
  activeEmployees: number;
  ddoCount: number;
  designationsCount: number;
  newJoiningsThisMonth: number;
  retirementsThisMonth: number;
}

export interface AttendanceRecord {
  employeeId?: number;
  employeeName: string;
  departmentName: string;
  totalDays: number;
  present: number;
  absent: number;
  fullDayLeave: number;
  halfDayLeave: number;
}

export interface PayrollRecord {
  ddoId?: number;
  ddoName: string;
  totalNetPayable: number;
  formattedAmount?: string;
  status: string;
}

@Component({
  selector: 'app-orgnization-dashboard',
  standalone: true,
  imports: [
    NgApexchartsModule,
    MatButtonModule,
    MatCardModule,
    SharedModule,
  ],
  templateUrl: './orgnization-dashboard.component.html',
  styleUrl: './orgnization-dashboard.component.scss'
})
export class OrgnizationDashboardComponent implements OnInit {
  @Input() isBranchHeadView: boolean = false;
  isBranchHead: boolean = false;
  isSuperAdmin: boolean = false;
  isOrgAdmin: boolean = false;
  userOrgId: number | null = null;
  userBranchId: number | null = null;
  organizationLabel: string = '';
  branchLabel: string = '';
  selectedOrgId: number | null = null;
  selectedBranchId: number | null = null;
  organizationList: any[] = [];
  branchList: any[] = [];
  @ViewChild('lineChart', { static: false }) lineChart!: ChartComponent;
  @ViewChild('donutChart', { static: false }) donutChart!: ChartComponent;
  @ViewChild('pieChart', { static: false }) pieChart!: ChartComponent;

  isLoading: boolean = false;
  chartsLoaded: boolean = false;

  // 6 Top Metric Cards - Real dynamic counts
  stats: HrmsStats = {
    totalEmployees: 0,
    activeEmployees: 0,
    ddoCount: 0,
    designationsCount: 0,
    newJoiningsThisMonth: 0,
    retirementsThisMonth: 0
  };

  // Dynamic Department list loaded from database
  selectedDepartment: string = 'ALL DEPARTMENTS';
  departmentOptions: string[] = ['ALL DEPARTMENTS'];

  // Dynamic Months generated from actual current calendar
  selectedAttendanceMonth: string = '';
  selectedPayrollMonth: string = '';
  monthOptions: string[] = [];

  // Attendance Records
  allAttendanceRecords: AttendanceRecord[] = [];
  filteredAttendanceList: AttendanceRecord[] = [];
  attendancePage: number = 1;
  attendancePageSize: number = 12;

  // Payroll Records
  allPayrollRecords: PayrollRecord[] = [];
  filteredPayrollList: PayrollRecord[] = [];
  payrollPage: number = 1;
  payrollPageSize: number = 14;

  // Charts Options
  lineChartOptions!: Partial<LineChartOptions>;
  donutChartOptions!: Partial<PieDonutChartOptions>; // Gender Distribution (Full ring donut chart)
  pieChartOptions!: Partial<PieDonutChartOptions>;   // Designation-wise Ratio (Pie chart with legend on right)

  constructor(
    private masterService: MasterServiceService,
    private commonService: CommonService,
    private cdr: ChangeDetectorRef
  ) {}

  ngOnInit(): void {
    this.initUserScope();
    this.generateMonthOptions();
    this.initChartOptions();
    this.loadHrmsDashboard();
  }

  private initUserScope(): void {
    try {
      const currentUser = JSON.parse(localStorage.getItem('currentUser') || 'null');
      const roles: string[] = (currentUser?.roles || []).map((r: any) => String(r).toUpperCase());
      this.isSuperAdmin = roles.some((r) => ['SUP-ADMIN', 'SUPERADMIN', 'SUPER_ADMIN'].includes(r));
      this.isOrgAdmin = !this.isSuperAdmin && roles.includes('ADMIN');
      this.isBranchHead = !this.isSuperAdmin && !this.isOrgAdmin;
      this.userOrgId = currentUser?.organizationId ? Number(currentUser.organizationId) : null;
      this.userBranchId = currentUser?.branchId ? Number(currentUser.branchId) : null;
      this.organizationLabel = currentUser?.organizationName || '';
      this.branchLabel = currentUser?.branchName || '';

      if (this.isSuperAdmin) {
        this.selectedOrgId = null;
        this.selectedBranchId = null;
        this.loadOrganizationsDropdown();
        this.loadBranchesDropdown(null);
      } else if (this.isOrgAdmin) {
        this.selectedOrgId = this.userOrgId;
        this.selectedBranchId = null;
        this.loadBranchesDropdown(this.userOrgId);
      } else {
        this.selectedOrgId = this.userOrgId;
        this.selectedBranchId = this.userBranchId;
      }
    } catch {
      this.isSuperAdmin = false;
      this.isOrgAdmin = false;
      this.isBranchHead = true;
    }
  }

  private get effectiveOrgId(): number | null {
    return this.isSuperAdmin ? this.selectedOrgId : this.userOrgId;
  }

  private get effectiveBranchId(): number | null {
    if (this.isSuperAdmin || this.isOrgAdmin) {
      return this.selectedBranchId;
    }
    return this.userBranchId;
  }

  private loadOrganizationsDropdown(): void {
    this.masterService.getAllOrganization({ dropdown: true, activeFlag: 'Y' }).subscribe({
      next: (res: any) => {
        this.organizationList = res?.content || (Array.isArray(res) ? res : []);
      },
      error: (err) => console.error('Error loading organizations:', err)
    });
  }

  private loadBranchesDropdown(organizationId: number | null): void {
    const params: any = { dropdown: true, activeFlag: 'Y' };
    if (organizationId) {
      params.organizationId = organizationId;
    }
    this.masterService.getAllBranch(params).subscribe({
      next: (res: any) => {
        this.branchList = res?.content || (Array.isArray(res) ? res : []);
      },
      error: (err) => console.error('Error loading branches:', err)
    });
  }

  onOrganizationFilterChange(val: string): void {
    this.selectedOrgId = val ? Number(val) : null;
    this.selectedBranchId = null;
    this.attendancePage = 1;
    this.payrollPage = 1;
    this.selectedDepartment = 'ALL DEPARTMENTS';
    this.loadBranchesDropdown(this.selectedOrgId);
    this.loadHrmsDashboard();
  }

  onBranchFilterChange(val: string): void {
    this.selectedBranchId = val ? Number(val) : null;
    this.attendancePage = 1;
    this.payrollPage = 1;
    this.selectedDepartment = 'ALL DEPARTMENTS';
    this.loadHrmsDashboard();
  }

  /**
   * Dynamically generate 12-month calendar dropdown based on current year and month
   */
  private generateMonthOptions(): void {
    const months = [
      'January', 'February', 'March', 'April', 'May', 'June',
      'July', 'August', 'September', 'October', 'November', 'December'
    ];

    const today = new Date();
    const currentYear = today.getFullYear();
    const currentMonthIdx = today.getMonth(); // 0-based

    this.monthOptions = [];
    for (let i = 0; i < 12; i++) {
      this.monthOptions.push(`${months[i]} ${currentYear}`);
    }

    const defaultCurrentMonth = `${months[currentMonthIdx]} ${currentYear}`;
    this.selectedAttendanceMonth = defaultCurrentMonth;
    this.selectedPayrollMonth = defaultCurrentMonth;
  }

  /**
   * Parse Month & Year from "October 2026"
   */
  private parseMonthYear(monthStr: string): { month: number; year: number } {
    const months = [
      'January', 'February', 'March', 'April', 'May', 'June',
      'July', 'August', 'September', 'October', 'November', 'December'
    ];

    if (!monthStr) {
      const now = new Date();
      return { month: now.getMonth() + 1, year: now.getFullYear() };
    }

    const parts = monthStr.trim().split(' ');
    const monthName = parts[0];
    const year = parts.length > 1 ? parseInt(parts[1], 10) : new Date().getFullYear();
    const mIdx = months.findIndex(m => m.toLowerCase() === monthName.toLowerCase());
    return {
      month: mIdx >= 0 ? mIdx + 1 : new Date().getMonth() + 1,
      year: isNaN(year) ? new Date().getFullYear() : year
    };
  }

  /**
   * Fetch 100% dynamic data from the backend database in a single lightweight call
   */
  loadHrmsDashboard(): void {
    this.isLoading = true;
    const { month, year } = this.parseMonthYear(this.selectedAttendanceMonth);

    this.masterService.getHrmsDashboardOverview({
      organizationId: this.effectiveOrgId,
      branchId: this.effectiveBranchId,
      month,
      year
    }).subscribe({
      next: (res: any) => {
        this.isLoading = false;
        if (res) {
          // 1. Dynamic Stats from DB
          if (res.stats) {
            this.stats = {
              totalEmployees: res.stats.totalEmployees ?? 0,
              activeEmployees: res.stats.activeEmployees ?? 0,
              ddoCount: res.stats.ddoCount ?? 0,
              designationsCount: res.stats.designationsCount ?? 0,
              newJoiningsThisMonth: res.stats.newJoiningsThisMonth ?? 0,
              retirementsThisMonth: res.stats.retirementsThisMonth ?? 0,
            };
          }

          // 2. Dynamic Department Options from DB
          if (res.departmentList && Array.isArray(res.departmentList) && res.departmentList.length > 0) {
            this.departmentOptions = res.departmentList;
          }

          // 3. Dynamic Attendance from DB
          if (res.departmentAttendance && Array.isArray(res.departmentAttendance)) {
            this.allAttendanceRecords = res.departmentAttendance;
            this.filterAttendance();
          } else {
            this.allAttendanceRecords = [];
            this.filteredAttendanceList = [];
          }

          // 4. Dynamic Payroll from DB
          if (res.monthlyPayroll && Array.isArray(res.monthlyPayroll)) {
            this.allPayrollRecords = res.monthlyPayroll;
            this.filterPayroll();
          } else {
            this.allPayrollRecords = [];
            this.filteredPayrollList = [];
          }

          // 5. Dynamic Joinings vs Retirements
          if (res.joiningsVsRetirements) {
            const months = res.joiningsVsRetirements.months || ['Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun', 'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec'];
            const joinings = res.joiningsVsRetirements.joinings || [];
            const retirements = res.joiningsVsRetirements.retirements || [];
            this.updateLineChart(months, joinings, retirements);
          }

          // 6. Dynamic Gender Distribution (Donut ring chart matching user screenshot)
          if (res.genderDistribution) {
            const male = Number(res.genderDistribution.malePercentage || 0);
            const female = Number(res.genderDistribution.femalePercentage || 0);
            if (male > 0 || female > 0) {
              this.updateDonutChart([male, female], ['Male', 'Female']);
            } else {
              this.updateDonutChart([], []);
            }
          }

          // 7. Dynamic Designation-wise Ratio (Pie chart matching user screenshot)
          if (res.designationRatio && res.designationRatio.labels && res.designationRatio.percentages) {
            const labels = res.designationRatio.labels || [];
            const percentages = res.designationRatio.percentages || [];
            if (labels.length > 0 && percentages.length > 0) {
              this.updatePieChart(labels, percentages);
            } else {
              this.updatePieChart([], []);
            }
          } else {
            this.updatePieChart([], []);
          }

          this.chartsLoaded = true;
          this.cdr.markForCheck();
        }
      },
      error: (err: any) => {
        this.isLoading = false;
        this.chartsLoaded = true;
        this.cdr.markForCheck();
        console.error('Failed to load dynamic HRMS dashboard:', err);
      }
    });
  }

  private initChartOptions(): void {
    // 1. Line Chart: Monthly Joinings vs Retirements
    this.lineChartOptions = {
      series: [
        { name: 'Joinings', data: [] },
        { name: 'Retirements', data: [] }
      ],
      chart: {
        height: 340,
        type: 'line',
        toolbar: {
          show: true,
          tools: {
            download: true,
            selection: true,
            zoom: true,
            zoomin: true,
            zoomout: true,
            pan: true,
            reset: true
          }
        }
      },
      colors: ['#008ffb', '#00e396'],
      dataLabels: { enabled: false },
      stroke: { curve: 'smooth', width: 3 },
      markers: { size: 4, hover: { sizeOffset: 3 } },
      xaxis: {
        categories: ['Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun', 'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec'],
        axisBorder: { show: true, color: '#e5e7eb' },
        labels: { style: { colors: '#6b7280', fontSize: '12px' } }
      },
      yaxis: {
        min: 0,
        forceNiceScale: true,
        labels: {
          formatter: (val) => Math.round(val).toString(),
          style: { colors: '#6b7280', fontSize: '12px' }
        }
      },
      grid: { borderColor: '#f1f5f9', strokeDashArray: 2 },
      legend: {
        position: 'bottom',
        horizontalAlign: 'center',
        markers: { fillColors: ['#008ffb', '#00e396'] }
      },
      tooltip: { theme: 'light' }
    };

    // 2. Gender Distribution: Full Ring Donut Chart (Matching User Screenshot)
    this.donutChartOptions = {
      series: [],
      labels: ['Male', 'Female'],
      chart: {
        type: 'donut',
        height: 320
      },
      stroke: {
        show: true,
        width: 2,
        colors: ['#ffffff']
      },
      plotOptions: {
        pie: {
          donut: {
            size: '68%',
            labels: {
              show: false
            }
          }
        }
      },
      colors: ['#008ffb', '#00e396'],
      dataLabels: {
        enabled: true,
        formatter: (val: any) => `${parseFloat(val).toFixed(1)}%`,
        style: {
          fontSize: '12px',
          fontWeight: 700,
          colors: ['#ffffff']
        },
        dropShadow: { enabled: false }
      },
      legend: {
        show: true,
        position: 'bottom',
        horizontalAlign: 'center',
        fontSize: '13px',
        markers: {
          shape: 'circle'
        }
      },
      tooltip: {
        y: { formatter: (val) => `${val}%` }
      }
    };

    // 3. Designation-wise Ratio: Full Pie Chart with Legend on Right (Matching User Screenshot)
    this.pieChartOptions = {
      series: [],
      labels: [],
      chart: {
        type: 'pie',
        height: 320
      },
      stroke: {
        show: true,
        width: 2,
        colors: ['#ffffff']
      },
      plotOptions: {
        pie: {
          expandOnClick: true
        }
      },
      colors: ['#008ffb', '#00e396', '#feb019', '#ff4560', '#775dd0', '#00b4d8', '#7209b7', '#ff6b6b'],
      dataLabels: {
        enabled: true,
        formatter: (val: any) => `${parseFloat(val).toFixed(1)}%`,
        style: {
          fontSize: '12px',
          fontWeight: 700,
          colors: ['#ffffff']
        },
        dropShadow: { enabled: false }
      },
      legend: {
        show: true,
        position: 'right',
        horizontalAlign: 'center',
        fontSize: '13px',
        markers: {
          shape: 'circle'
        }
      },
      tooltip: {
        y: { formatter: (val) => `${val}%` }
      }
    };
  }

  private updateLineChart(months: string[], joinings: number[], retirements: number[]): void {
    const maxVal = Math.max(...joinings, ...retirements, 5);
    this.lineChartOptions = {
      ...this.lineChartOptions,
      series: [
        { name: 'Joinings', data: joinings },
        { name: 'Retirements', data: retirements }
      ],
      xaxis: {
        ...this.lineChartOptions.xaxis,
        categories: months
      },
      yaxis: {
        ...this.lineChartOptions.yaxis,
        max: maxVal
      }
    };
  }

  private updateDonutChart(series: number[], labels: string[] = ['Male', 'Female']): void {
    this.donutChartOptions = {
      ...this.donutChartOptions,
      series: series && series.length > 0 ? series : [],
      labels: labels
    };
  }

  private updatePieChart(labels: string[], series: number[]): void {
    this.pieChartOptions = {
      ...this.pieChartOptions,
      labels: labels && labels.length > 0 ? labels : [],
      series: series && series.length > 0 ? series : []
    };
  }

  // Attendance Filter
  onDepartmentChange(dept: string): void {
    this.selectedDepartment = dept;
    this.attendancePage = 1;
    this.filterAttendance();
  }

  onAttendanceMonthChange(month: string): void {
    this.selectedAttendanceMonth = month;
    this.attendancePage = 1;
    this.loadHrmsDashboard();
  }

  filterAttendance(): void {
    if (!this.selectedDepartment || this.selectedDepartment === 'ALL DEPARTMENTS') {
      this.filteredAttendanceList = [...this.allAttendanceRecords];
    } else {
      const target = this.selectedDepartment.trim().toUpperCase();
      this.filteredAttendanceList = this.allAttendanceRecords.filter(
        item => item.departmentName && item.departmentName.trim().toUpperCase().includes(target)
      );
    }
  }

  get paginatedAttendance(): AttendanceRecord[] {
    const start = (this.attendancePage - 1) * this.attendancePageSize;
    return this.filteredAttendanceList.slice(start, start + this.attendancePageSize);
  }

  get totalAttendancePages(): number {
    return Math.ceil(this.filteredAttendanceList.length / this.attendancePageSize) || 1;
  }

  prevAttendancePage(): void {
    if (this.attendancePage > 1) this.attendancePage--;
  }

  nextAttendancePage(): void {
    if (this.attendancePage < this.totalAttendancePages) this.attendancePage++;
  }

  // Payroll Filter
  onPayrollMonthChange(month: string): void {
    this.selectedPayrollMonth = month;
    this.payrollPage = 1;
    const { month: m, year } = this.parseMonthYear(month);
    this.masterService.getHrmsMonthlyPayroll(m, year, this.effectiveOrgId, this.effectiveBranchId).subscribe({
      next: (data) => {
        if (data && Array.isArray(data)) {
          this.allPayrollRecords = data;
          this.filterPayroll();
        }
      },
      error: (err) => console.error('Payroll fetch error:', err)
    });
  }

  filterPayroll(): void {
    this.filteredPayrollList = [...this.allPayrollRecords];
  }

  get paginatedPayroll(): PayrollRecord[] {
    const start = (this.payrollPage - 1) * this.payrollPageSize;
    return this.filteredPayrollList.slice(start, start + this.payrollPageSize);
  }

  get totalPayrollPages(): number {
    return Math.ceil(this.filteredPayrollList.length / this.payrollPageSize) || 1;
  }

  prevPayrollPage(): void {
    if (this.payrollPage > 1) this.payrollPage--;
  }

  nextPayrollPage(): void {
    if (this.payrollPage < this.totalPayrollPages) this.payrollPage++;
  }

  formatInr(val: number): string {
    if (val == null) return '₹0.00';
    return '₹' + Number(val).toLocaleString('en-IN', { minimumFractionDigits: 2, maximumFractionDigits: 2 });
  }
}
