import { Component, OnInit } from '@angular/core';
import { CommonModule } from '@angular/common';
import { MatIconModule } from '@angular/material/icon';
import { MasterServiceService } from 'app/masters/_service/master-service.service';
import moment from 'moment';

@Component({
  selector: 'app-employee-holiday',
  standalone: true,
  imports: [CommonModule, MatIconModule],
  templateUrl: './employee-holiday.component.html',
  styleUrls: ['./employee-holiday.component.scss'],
})
export class EmployeeHolidayComponent implements OnInit {
  loading = true;
  holidays: any[] = [];
  todayStr = moment().format('YYYY-MM-DD');

  constructor(private masterService: MasterServiceService) {}

  ngOnInit(): void {
    this.masterService.getAllActiveHolidayList().subscribe({
      next: (res: any) => {
        const list = Array.isArray(res) ? res : [];
        this.holidays = list.sort((a: any, b: any) =>
          String(a.holiday || '').localeCompare(String(b.holiday || ''))
        );
        this.loading = false;
      },
      error: () => {
        this.holidays = [];
        this.loading = false;
      },
    });
  }

  isUpcoming(dateVal: string): boolean {
    return !!dateVal && String(dateVal) >= this.todayStr;
  }

  getDayName(dateVal: string): string {
    return dateVal ? moment(dateVal).format('dddd') : '-';
  }
}
