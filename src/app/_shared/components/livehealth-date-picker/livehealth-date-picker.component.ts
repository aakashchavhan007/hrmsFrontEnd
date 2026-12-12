import {
  Component,
  ElementRef,
  EventEmitter,
  HostListener,
  Input,
  OnChanges,
  OnInit,
  Output,
  SimpleChanges,
  ViewChild
} from '@angular/core';
import { CommonModule } from '@angular/common';
import { FormsModule } from '@angular/forms';
import { MatIconModule } from '@angular/material/icon';
import { MatButtonModule } from '@angular/material/button';
import { OverlayModule, ConnectedPosition } from '@angular/cdk/overlay';
import moment from 'moment';

export interface CalendarDay {
  date: Date;
  dayNumber: number;
  isCurrentMonth: boolean;
  isFromDate: boolean;
  isToDate: boolean;
  isInRange: boolean;
  isToday: boolean;
  isFuture: boolean;
  isDisabled: boolean;
}

@Component({
  selector: 'app-livehealth-date-picker',
  standalone: true,
  imports: [CommonModule, FormsModule, MatIconModule, MatButtonModule, OverlayModule],
  templateUrl: './livehealth-date-picker.component.html',
  styleUrls: ['./livehealth-date-picker.component.scss']
})
export class LivehealthDatePickerComponent implements OnInit, OnChanges {
  overlayPositions: ConnectedPosition[] = [
    {
      originX: 'end',
      originY: 'bottom',
      overlayX: 'end',
      overlayY: 'top',
      offsetY: 6
    },
    {
      originX: 'start',
      originY: 'bottom',
      overlayX: 'start',
      overlayY: 'top',
      offsetY: 6
    },
    {
      originX: 'end',
      originY: 'top',
      overlayX: 'end',
      overlayY: 'bottom',
      offsetY: -6
    }
  ];
  @Input() title: string = 'Latest Updated';
  @Input() fromDate: Date | null = null;
  @Input() toDate: Date | null = null;
  @Input() selectedDateRange: string = 'TODAY';

  @Output() rangeChange = new EventEmitter<{
    fromDate: Date;
    toDate: Date;
    rangeKey: string;
    formattedLabel: string;
  }>();

  @ViewChild('pickerContainer') pickerContainer!: ElementRef;

  isOpen: boolean = false;

  presets = [
    { key: 'TODAY', label: 'Today' },
    { key: 'YESTERDAY', label: 'Yesterday' },
    { key: 'LAST_7_DAYS', label: 'Last 7 Days' },
    { key: 'LAST_15_DAYS', label: 'Last 15 Days' },
    { key: 'THIS_MONTH', label: 'This Month' },
    { key: 'LAST_MONTH', label: 'Last Month' },
    { key: 'CUSTOM', label: 'Custom Range' }
  ];

  draftPreset: string = 'TODAY';
  draftFromDate: Date = new Date();
  draftToDate: Date = new Date();

  fromHour: number = 0;
  fromMinute: number = 0;
  toHour: number = 23;
  toMinute: number = 59;

  hours: number[] = Array.from({ length: 24 }, (_, i) => i);
  minutes: number[] = Array.from({ length: 60 }, (_, i) => i);

  months: string[] = [
    'January', 'February', 'March', 'April', 'May', 'June',
    'July', 'August', 'September', 'October', 'November', 'December'
  ];
  years: number[] = [];

  leftMonth: number = new Date().getMonth();
  leftYear: number = new Date().getFullYear();

  rightMonth: number = new Date().getMonth();
  rightYear: number = new Date().getFullYear();

  leftCalendarDays: CalendarDay[] = [];
  rightCalendarDays: CalendarDay[] = [];

  selectingStep: 'FROM' | 'TO' = 'FROM';

  constructor(private elementRef: ElementRef) {
    const currYear = new Date().getFullYear();
    for (let y = currYear - 5; y <= currYear + 5; y++) {
      this.years.push(y);
    }
  }

  ngOnInit(): void {
    this.syncFromInputs();
  }

  ngOnChanges(changes: SimpleChanges): void {
    if (changes['fromDate'] || changes['toDate'] || changes['selectedDateRange']) {
      this.syncFromInputs();
    }
  }

  private syncFromInputs(): void {
    if (!this.fromDate || !this.toDate) {
      this.applyPresetDates(this.selectedDateRange || 'TODAY', false);
    } else {
      this.draftFromDate = new Date(this.fromDate);
      this.draftToDate = new Date(this.toDate);
      this.draftPreset = this.selectedDateRange || 'TODAY';
      if (this.draftPreset === 'TODAY') {
        this.fromHour = 0;
        this.fromMinute = 0;
        this.toHour = 23;
        this.toMinute = 59;
        this.draftFromDate.setHours(0, 0, 0, 0);
        this.draftToDate.setHours(23, 59, 59, 999);
      } else {
        this.fromHour = this.draftFromDate.getHours();
        this.fromMinute = this.draftFromDate.getMinutes();
        this.toHour = this.draftToDate.getHours();
        this.toMinute = this.draftToDate.getMinutes();
      }
    }
    this.initCalendars();
  }

  togglePicker(event?: Event): void {
    if (event) {
      event.stopPropagation();
    }
    this.isOpen = !this.isOpen;
    if (this.isOpen) {
      this.draftPreset = this.selectedDateRange || 'TODAY';
      this.draftFromDate = this.fromDate ? new Date(this.fromDate) : new Date();
      this.draftToDate = this.toDate ? new Date(this.toDate) : new Date();
      if (this.draftPreset === 'TODAY') {
        this.fromHour = 0;
        this.fromMinute = 0;
        this.toHour = 23;
        this.toMinute = 59;
        this.draftFromDate.setHours(0, 0, 0, 0);
        this.draftToDate.setHours(23, 59, 59, 999);
      } else {
        this.fromHour = this.draftFromDate.getHours();
        this.fromMinute = this.draftFromDate.getMinutes();
        this.toHour = this.draftToDate.getHours();
        this.toMinute = this.draftToDate.getMinutes();
      }
      this.initCalendars();
    }
  }

  closePicker(): void {
    this.isOpen = false;
  }

  @HostListener('document:click', ['$event'])
  onDocumentClick(event: MouseEvent): void {
    const target = event.target as HTMLElement;
    if (target && target.closest && (target.closest('.cdk-overlay-pane') || target.closest('.lh-popover-card'))) {
      return;
    }
    if (this.isOpen && this.elementRef && !this.elementRef.nativeElement.contains(event.target)) {
      this.closePicker();
    }
  }

  initCalendars(): void {
    this.leftMonth = this.draftFromDate.getMonth();
    this.leftYear = this.draftFromDate.getFullYear();

    // Right calendar defaults to To date month/year, or current month
    this.rightMonth = this.draftToDate.getMonth();
    this.rightYear = this.draftToDate.getFullYear();

    this.rebuildCalendars();
  }

  selectPreset(key: string): void {
    this.draftPreset = key;
    if (key === 'CUSTOM') {
      this.selectingStep = 'FROM';
      return;
    }
    this.applyPresetDates(key, true);
  }

  applyPresetDates(key: string, updateCalendars: boolean = true): void {
    const today = new Date();
    let from = new Date(today);
    let to = new Date(today);
    let fromH = 0;
    let fromM = 0;
    let toH = 23;
    let toM = 59;

    switch (key) {
      case 'TODAY':
        from = new Date(today);
        to = new Date(today);
        fromH = 0;
        fromM = 0;
        toH = 23;
        toM = 59;
        break;

      case 'YESTERDAY': {
        const y = new Date(today);
        y.setDate(today.getDate() - 1);
        from = new Date(y);
        to = new Date(y);
        fromH = 0;
        fromM = 0;
        toH = 23;
        toM = 59;
        break;
      }

      case 'LAST_7_DAYS': {
        const f = new Date(today);
        f.setDate(today.getDate() - 6);
        from = f;
        to = new Date(today);
        fromH = 0;
        fromM = 0;
        toH = 23;
        toM = 59;
        break;
      }

      case 'LAST_15_DAYS': {
        const f = new Date(today);
        f.setDate(today.getDate() - 14);
        from = f;
        to = new Date(today);
        fromH = 0;
        fromM = 0;
        toH = 23;
        toM = 59;
        break;
      }

      case 'THIS_MONTH':
        from = new Date(today.getFullYear(), today.getMonth(), 1);
        to = new Date(today.getFullYear(), today.getMonth() + 1, 0);
        fromH = 0;
        fromM = 0;
        toH = 23;
        toM = 59;
        break;

      case 'LAST_MONTH':
        from = new Date(today.getFullYear(), today.getMonth() - 1, 1);
        to = new Date(today.getFullYear(), today.getMonth(), 0);
        fromH = 0;
        fromM = 0;
        toH = 23;
        toM = 59;
        break;

      default:
        from = new Date(today);
        to = new Date(today);
        fromH = 0;
        fromM = 0;
        toH = 23;
        toM = 59;
        break;
    }

    from.setHours(fromH, fromM, 0, 0);
    to.setHours(toH, toM, 59, 999);

    this.draftFromDate = from;
    this.draftToDate = to;
    this.fromHour = fromH;
    this.fromMinute = fromM;
    this.toHour = toH;
    this.toMinute = toM;

    if (updateCalendars) {
      this.initCalendars();
    }
  }

  onLeftMonthChange(): void {
    this.rebuildCalendars();
  }

  onRightMonthChange(): void {
    this.rebuildCalendars();
  }

  rebuildCalendars(): void {
    this.leftCalendarDays = this.generateDaysForMonth(this.leftYear, this.leftMonth, 'LEFT');
    this.rightCalendarDays = this.generateDaysForMonth(this.rightYear, this.rightMonth, 'RIGHT');
  }

  generateDaysForMonth(year: number, month: number, side: 'LEFT' | 'RIGHT'): CalendarDay[] {
    const days: CalendarDay[] = [];
    const firstDay = new Date(year, month, 1);
    const lastDay = new Date(year, month + 1, 0);

    // Week starts on Monday: Monday=1 ... Sunday=7
    let startingDayOfWeek = firstDay.getDay(); // 0 is Sun, 1 is Mon...
    if (startingDayOfWeek === 0) startingDayOfWeek = 7;

    // Previous month filler days
    const prevMonthLastDay = new Date(year, month, 0).getDate();
    for (let i = startingDayOfWeek - 1; i > 0; i--) {
      const date = new Date(year, month - 1, prevMonthLastDay - i + 1);
      days.push(this.createCalendarDay(date, false, side));
    }

    // Current month days
    for (let d = 1; d <= lastDay.getDate(); d++) {
      const date = new Date(year, month, d);
      days.push(this.createCalendarDay(date, true, side));
    }

    // Always fill to 42 days (6 full weeks of 7 days) matching LiveHealth Images 1, 3 & 4
    const remaining = 42 - days.length;
    for (let i = 1; i <= remaining; i++) {
      const date = new Date(year, month + 1, i);
      days.push(this.createCalendarDay(date, false, side));
    }

    return days;
  }

  createCalendarDay(date: Date, isCurrentMonth: boolean, side: 'LEFT' | 'RIGHT'): CalendarDay {
    const today = new Date();
    const isToday =
      date.getDate() === today.getDate() &&
      date.getMonth() === today.getMonth() &&
      date.getFullYear() === today.getFullYear();

    const isFuture = this.compareDays(date, today) > 0;

    const isFrom = isCurrentMonth && this.isSameDay(date, this.draftFromDate);
    const isTo = isCurrentMonth && this.isSameDay(date, this.draftToDate);

    const isInRange =
      isCurrentMonth &&
      this.draftFromDate &&
      this.draftToDate &&
      this.compareDays(date, this.draftFromDate) >= 0 &&
      this.compareDays(date, this.draftToDate) <= 0;

    let isDisabled = false;
    if (side === 'LEFT') {
      // First calendar (From Date): all dates after current date (today) are disabled
      // e.g., if today is 12th Sep, dates 13 to 30 and future months are disabled
      isDisabled = this.compareDays(date, today) > 0;
    } else if (side === 'RIGHT') {
      // Second calendar (To Date): dates before From Date are disabled
      // e.g., if From Date is 12th Sep, dates 1 to 11 are disabled; 12 onwards are enabled
      if (this.draftFromDate) {
        isDisabled = this.compareDays(date, this.draftFromDate) < 0;
      }
    }

    return {
      date,
      dayNumber: date.getDate(),
      isCurrentMonth,
      isFromDate: isFrom,
      isToDate: isTo,
      isInRange: isInRange,
      isToday,
      isFuture,
      isDisabled
    };
  }

  onLeftDayClick(day: CalendarDay): void {
    if (day.isDisabled) {
      return;
    }
    this.draftPreset = 'CUSTOM';
    const clickedDate = new Date(day.date);
    clickedDate.setHours(this.fromHour, this.fromMinute, 0);

    // If clicked day is from another month, automatically update left calendar month/year
    if (!day.isCurrentMonth || clickedDate.getMonth() !== this.leftMonth || clickedDate.getFullYear() !== this.leftYear) {
      this.leftMonth = clickedDate.getMonth();
      this.leftYear = clickedDate.getFullYear();
    }

    this.draftFromDate = clickedDate;

    // If fromDate is now greater than toDate, adjust toDate
    if (this.draftToDate && this.compareDays(this.draftFromDate, this.draftToDate) > 0) {
      this.draftToDate = new Date(clickedDate);
      this.draftToDate.setHours(this.toHour, this.toMinute, 59);
      if (this.draftToDate.getMonth() !== this.rightMonth || this.draftToDate.getFullYear() !== this.rightYear) {
        this.rightMonth = this.draftToDate.getMonth();
        this.rightYear = this.draftToDate.getFullYear();
      }
    }

    this.rebuildCalendars();
  }

  onRightDayClick(day: CalendarDay): void {
    if (day.isDisabled) {
      return;
    }
    this.draftPreset = 'CUSTOM';
    const clickedDate = new Date(day.date);
    clickedDate.setHours(this.toHour, this.toMinute, 59);

    // If clicked day is from another month (e.g. October 2nd clicked while viewing September in Image 3):
    // Automatically switch right calendar to that month/year! (Matching Image 3 -> Image 4)
    if (!day.isCurrentMonth || clickedDate.getMonth() !== this.rightMonth || clickedDate.getFullYear() !== this.rightYear) {
      this.rightMonth = clickedDate.getMonth();
      this.rightYear = clickedDate.getFullYear();
    }

    this.draftToDate = clickedDate;

    // If toDate is earlier than fromDate, adjust fromDate backward
    if (this.draftFromDate && this.compareDays(this.draftToDate, this.draftFromDate) < 0) {
      this.draftFromDate = new Date(clickedDate);
      this.draftFromDate.setHours(this.fromHour, this.fromMinute, 0);
      if (this.draftFromDate.getMonth() !== this.leftMonth || this.draftFromDate.getFullYear() !== this.leftYear) {
        this.leftMonth = this.draftFromDate.getMonth();
        this.leftYear = this.draftFromDate.getFullYear();
      }
    }

    this.rebuildCalendars();
  }

  onDayClick(day: CalendarDay): void {
    this.onRightDayClick(day);
  }

  onTimeChange(): void {
    this.draftFromDate.setHours(this.fromHour, this.fromMinute, 0);
    this.draftToDate.setHours(this.toHour, this.toMinute, 59);
  }

  applySelection(): void {
    if (this.draftFromDate > this.draftToDate) {
      const temp = this.draftFromDate;
      this.draftFromDate = this.draftToDate;
      this.draftToDate = temp;
    }

    this.fromDate = new Date(this.draftFromDate);
    this.toDate = new Date(this.draftToDate);
    this.selectedDateRange = this.draftPreset;

    this.rangeChange.emit({
      fromDate: this.fromDate,
      toDate: this.toDate,
      rangeKey: this.selectedDateRange,
      formattedLabel: this.getDisplayLabel()
    });

    this.closePicker();
  }

  cancelSelection(): void {
    this.closePicker();
  }

  getDisplayLabel(): string {
    if (!this.fromDate || !this.toDate) {
      return moment().format('Do MMM, YYYY') + ' - ' + moment().format('Do MMM, YYYY');
    }
    const fromStr = moment(this.fromDate).format('Do MMM, YYYY');
    const toStr = moment(this.toDate).format('Do MMM, YYYY');
    return `${fromStr} - ${toStr}`;
  }

  formatInputDate(date: Date, hour: number, minute: number): string {
    const d = new Date(date);
    d.setHours(hour, minute);
    return moment(d).format('DD-MM-YYYY HH:mm');
  }

  pad(num: number): string {
    return num < 10 ? '0' + num : '' + num;
  }

  private isSameDay(d1: Date, d2: Date): boolean {
    if (!d1 || !d2) return false;
    return (
      d1.getFullYear() === d2.getFullYear() &&
      d1.getMonth() === d2.getMonth() &&
      d1.getDate() === d2.getDate()
    );
  }

  private compareDays(d1: Date, d2: Date): number {
    const t1 = new Date(d1.getFullYear(), d1.getMonth(), d1.getDate()).getTime();
    const t2 = new Date(d2.getFullYear(), d2.getMonth(), d2.getDate()).getTime();
    return t1 - t2;
  }
}
