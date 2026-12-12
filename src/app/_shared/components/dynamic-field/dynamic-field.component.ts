import { Component, Input } from '@angular/core';
import { FormControl } from '@angular/forms';
import { SharedModule } from 'app/_shared/shared.module';
import { FieldConfig } from 'app/_shared/utils/field.interface';

@Component({
  selector: 'app-dynamic-field',
  standalone: true,
  imports: [SharedModule],
  templateUrl: './dynamic-field.component.html',
  styleUrls: ['./dynamic-field.component.scss']
})
export class DynamicFieldComponent {

  @Input({ required: true }) config!: FieldConfig;
  @Input({ required: true }) control!: FormControl;

  // ✅ ERROR MESSAGE
  getErrorMessage(): string {

    if (!this.config?.validations?.length) return '';

    for (const rule of this.config.validations) {
      if (this.control.hasError(rule.key)) {
        return rule.message;
      }
    }

    return 'Invalid field';
  }

  // ✅ Allow digits ONLY when field is numeric
  allowOnlyDigits(event: KeyboardEvent) {

    if (this.config.inputType !== 'number') return;

    const allowedKeys = [
      'Backspace',
      'Delete',
      'ArrowLeft',
      'ArrowRight',
      'Tab'
    ];

    if (allowedKeys.includes(event.key)) return;

    if (!/^[0-9]$/.test(event.key)) {
      event.preventDefault();
    }
  }

  onPaste(event: ClipboardEvent) {

  if (this.config.inputType !== 'number') return;

  const pasted = event.clipboardData?.getData('text');

  if (!/^[0-9]+$/.test(pasted!)) {
    event.preventDefault();
  }
}


}
