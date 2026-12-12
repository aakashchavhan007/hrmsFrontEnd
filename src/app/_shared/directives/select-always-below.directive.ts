import { Directive, AfterViewInit, inject } from '@angular/core';
import { MatSelect } from '@angular/material/select';
import { ConnectedPosition } from '@angular/cdk/overlay';

@Directive({
  selector: 'mat-select:not([allowAbove]), mat-select[alwaysBelow]',
  standalone: true
})
export class SelectAlwaysBelowDirective implements AfterViewInit {
  private matSelect = inject(MatSelect, { optional: true, self: true });

  ngAfterViewInit(): void {
    if (this.matSelect) {
      const bottomPositions: ConnectedPosition[] = [
        {
          originX: 'start',
          originY: 'bottom',
          overlayX: 'start',
          overlayY: 'top',
        },
        {
          originX: 'end',
          originY: 'bottom',
          overlayX: 'end',
          overlayY: 'top',
        }
      ];
      this.matSelect._positions = bottomPositions;
    }
  }
}
