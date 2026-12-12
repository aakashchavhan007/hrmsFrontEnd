import {
  Component,
  ElementRef,
  EventEmitter,
  HostListener,
  Input,
  OnChanges,
  OnInit,
  Output,
  SimpleChanges
} from '@angular/core';
import { CommonModule } from '@angular/common';
import { FormsModule } from '@angular/forms';
import { MatIconModule } from '@angular/material/icon';
import { MatCheckboxModule } from '@angular/material/checkbox';
import { OverlayModule, ConnectedPosition } from '@angular/cdk/overlay';

@Component({
  selector: 'app-column-filter',
  standalone: true,
  imports: [CommonModule, FormsModule, MatIconModule, MatCheckboxModule, OverlayModule],
  templateUrl: './column-filter.component.html',
  styleUrls: ['./column-filter.component.scss']
})
export class ColumnFilterComponent implements OnInit, OnChanges {
  @Input() title: string = '';
  @Input() options: string[] = [];
  @Input() selectedValues?: string[];

  @Output() filterChange = new EventEmitter<string[]>();

  isOpen: boolean = false;
  searchText: string = '';
  filteredOptions: string[] = [];
  selectedMap: { [key: string]: boolean } = {};

  selectAllChecked: boolean = true;
  selectAllIndeterminate: boolean = false;

  overlayPositions: ConnectedPosition[] = [
    {
      originX: 'start',
      originY: 'bottom',
      overlayX: 'start',
      overlayY: 'top',
      offsetY: 2
    },
    {
      originX: 'end',
      originY: 'bottom',
      overlayX: 'end',
      overlayY: 'top',
      offsetY: 2
    },
    {
      originX: 'center',
      originY: 'bottom',
      overlayX: 'center',
      overlayY: 'top',
      offsetY: 2
    }
  ];

  constructor(private elementRef: ElementRef) {}

  ngOnInit(): void {
    this.syncOptions();
  }

  ngOnChanges(changes: SimpleChanges): void {
    if (changes['options'] || changes['selectedValues']) {
      this.syncOptions();
    }
  }

  syncOptions(): void {
    const opts = this.options || [];
    this.selectedMap = {};

    let selectedSet: Set<string>;
    if (this.selectedValues !== undefined && this.selectedValues !== null) {
      selectedSet = new Set(this.selectedValues);
    } else {
      // Default to all selected if no selectedValues was provided
      selectedSet = new Set(opts);
    }

    for (const opt of opts) {
      this.selectedMap[opt] = selectedSet.has(opt);
    }

    this.filterOptions();
    this.updateSelectAllState();
  }

  toggleDropdown(event: Event): void {
    event.stopPropagation();
    this.isOpen = !this.isOpen;
    if (this.isOpen) {
      this.searchText = '';
      this.filterOptions();
    }
  }

  closeDropdown(): void {
    this.isOpen = false;
  }

  @HostListener('document:click', ['$event'])
  onDocumentClick(event: MouseEvent): void {
    if (!this.isOpen) return;
    const target = event.target as HTMLElement;
    if (target && target.closest('.col-filter-dropdown')) {
      return;
    }
    const path = (event as any).composedPath ? (event as any).composedPath() : [];
    if (path.length > 0) {
      if (this.elementRef && path.includes(this.elementRef.nativeElement)) {
        return;
      }
    } else if (this.elementRef && this.elementRef.nativeElement.contains(event.target as Node)) {
      return;
    }
    this.closeDropdown();
  }

  @HostListener('document:keydown.escape')
  onEscape(): void {
    if (this.isOpen) {
      this.closeDropdown();
    }
  }

  onSearchChange(): void {
    this.filterOptions();
  }

  filterOptions(): void {
    const q = (this.searchText || '').toLowerCase().trim();
    if (!q) {
      this.filteredOptions = [...(this.options || [])];
    } else {
      this.filteredOptions = (this.options || []).filter(opt =>
        opt.toLowerCase().includes(q)
      );
    }
    this.updateSelectAllState();
  }

  updateSelectAllState(): void {
    const targetOptions = this.searchText ? this.filteredOptions : (this.options || []);
    if (!targetOptions || targetOptions.length === 0) {
      this.selectAllChecked = false;
      this.selectAllIndeterminate = false;
      return;
    }
    const selectedCount = targetOptions.filter(opt => !!this.selectedMap[opt]).length;
    this.selectAllChecked = selectedCount === targetOptions.length;
    this.selectAllIndeterminate = selectedCount > 0 && selectedCount < targetOptions.length;
  }

  onSelectAllCheckboxChange(checked: boolean): void {
    const targetOptions = this.searchText ? this.filteredOptions : (this.options || []);
    for (const opt of targetOptions) {
      this.selectedMap[opt] = checked;
    }
    this.updateSelectAllState();
    this.emitChange();
  }

  toggleSelectAll(): void {
    const newState = !this.selectAllChecked;
    const targetOptions = this.searchText ? this.filteredOptions : (this.options || []);
    for (const opt of targetOptions) {
      this.selectedMap[opt] = newState;
    }
    this.updateSelectAllState();
    this.emitChange();
  }

  onOptionCheckboxChange(opt: string, checked: boolean): void {
    this.selectedMap[opt] = checked;
    this.updateSelectAllState();
    this.emitChange();
  }

  toggleOption(opt: string): void {
    this.selectedMap[opt] = !this.selectedMap[opt];
    this.updateSelectAllState();
    this.emitChange();
  }

  emitChange(): void {
    const selected = (this.options || []).filter(opt => !!this.selectedMap[opt]);
    this.selectedValues = selected;
    this.filterChange.emit(selected);
  }

  hasActiveFilter(): boolean {
    if (!this.options || this.options.length === 0) return false;
    const selectedCount = this.options.filter(opt => !!this.selectedMap[opt]).length;
    return selectedCount < this.options.length;
  }
}
