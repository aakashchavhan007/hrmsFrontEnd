import { Injectable } from "@angular/core";
import {
  AbstractControl,
  ValidationErrors,
  ValidatorFn,
  Validators
} from "@angular/forms";
import { FieldConfig, ValidationConfig } from "./field.interface";

@Injectable({ providedIn: 'root' })
export class FieldRegistry {

  constructor(){}

  // 🔥 helper → creates custom pattern validator with correct key
  private patternValidator(
    regex: RegExp,
    key: string
  ): ValidatorFn {

    return (control: AbstractControl): ValidationErrors | null => {

      if (!control.value) return null;

      return regex.test(control.value)
        ? null
        : { [key]: true };
    };
  }

  // ===============================
  // FIELD BUILDER
  // ===============================
get(
  type: FieldConfig['type'],
  overrides?: Partial<FieldConfig>
): FieldConfig {

  const inputTypeMap: Record<string, string> = {
    email: 'email',
    number: 'text', // ⭐ NEVER use type=number
    date: 'text',
    time: 'text',
    'datetime-local': 'text'
  };

  const base: FieldConfig = {
    type,
    label: '',
    placeholder: '',
    inputType: inputTypeMap[type] ?? 'text',
    validations: []
  };

  return {
    ...base,
    ...overrides
  };
}

  // ===============================
  // BASIC VALIDATORS
  // ===============================

  required(message = 'This field is required'): ValidationConfig {
    return { validator: Validators.required, key: 'required', message };
  }

  minLength(length: number, message?: string): ValidationConfig {
    return {
      validator: Validators.minLength(length),
      key: 'minlength',
      message: message ?? `Minimum ${length} characters required`
    };
  }

  maxLength(length: number, message?: string): ValidationConfig {
    return {
      validator: Validators.maxLength(length),
      key: 'maxlength',
      message: message ?? `Maximum ${length} characters allowed`
    };
  }

  email(message = 'Invalid email address'): ValidationConfig {
    return {
      validator: Validators.email,
      key: 'email',
      message
    };
  }

  min(value: number, message?: string): ValidationConfig {
    return {
      validator: Validators.min(value),
      key: 'min',
      message: message ?? `Minimum value is ${value}`
    };
  }

  max(value: number, message?: string): ValidationConfig {
    return {
      validator: Validators.max(value),
      key: 'max',
      message: message ?? `Maximum value is ${value}`
    };
  }

  // ===============================
  // 🇮🇳 INDIAN VALIDATORS
  // ===============================

  aadhaar(message = 'Invalid Aadhaar number'): ValidationConfig {
    return {
      validator: this.patternValidator(/^[2-9][0-9]{11}$/, 'aadhaar'),
      key: 'aadhaar',
      message
    };
  }

  pan(message = 'Invalid PAN number'): ValidationConfig {
    return {
      validator: this.patternValidator(/^[A-Z]{5}[0-9]{4}[A-Z]$/, 'pan'),
      key: 'pan',
      message
    };
  }

  mobile(message = 'Invalid mobile number'): ValidationConfig {
    return {
      validator: this.patternValidator(/^[6-9][0-9]{9}$/, 'mobile'),
      key: 'mobile',
      message
    };
  }

  accountNumber(message = 'Invalid account number'): ValidationConfig {
    return {
      validator: this.patternValidator(/^[0-9]{9,18}$/, 'accountNumber'),
      key: 'accountNumber',
      message
    };
  }

  ifsc(message = 'Invalid IFSC code'): ValidationConfig {
    return {
      validator: this.patternValidator(/^[A-Z]{4}0[A-Z0-9]{6}$/, 'ifsc'),
      key: 'ifsc',
      message
    };
  }

  pinCode(message = 'Invalid PIN code'): ValidationConfig {
    return {
      validator: this.patternValidator(/^[1-9][0-9]{5}$/, 'pinCode'),
      key: 'pinCode',
      message
    };
  }

  gst(message = 'Invalid GST number'): ValidationConfig {
    return {
      validator: this.patternValidator(
        /^[0-9]{2}[A-Z]{5}[0-9]{4}[A-Z][A-Z0-9]Z[0-9A-Z]$/,
        'gst'
      ),
      key: 'gst',
      message
    };
  }

  // ===============================
  // 🔥 TEXT SAFETY
  // ===============================

  noStartSpace(message = 'Cannot start with space'): ValidationConfig {

    const validator: ValidatorFn = (control) => {

      if (!control.value) return null;

      return control.value.startsWith(' ')
        ? { noStartSpace: true }
        : null;
    };

    return { validator, key: 'noStartSpace', message };
  }

  notOnlySpaces(message = 'Value cannot be empty'): ValidationConfig {

    const validator: ValidatorFn = (control) => {

      if (!control.value) return null;

      return control.value.trim().length === 0
        ? { notOnlySpaces: true }
        : null;
    };

    return { validator, key: 'notOnlySpaces', message };
  }

  noStartDigit(message = 'Cannot start with a number'): ValidationConfig {

    const validator: ValidatorFn = (control) => {

      if (!control.value) return null;

      return /^[0-9]/.test(control.value)
        ? { noStartDigit: true }
        : null;
    };

    return { validator, key: 'noStartDigit', message };
  }

  noDigits(message = 'Digits are not allowed'): ValidationConfig {
    return {
      validator: this.patternValidator(/^[^0-9]*$/, 'noDigits'),
      key: 'noDigits',
      message
    };
  }

  onlyDigits(message = 'Only digits allowed'): ValidationConfig {
    return {
      validator: this.patternValidator(/^[0-9]*$/, 'onlyDigits'),
      key: 'onlyDigits',
      message
    };
  }

  noSpecialChars(message = 'Special characters are not allowed'): ValidationConfig {
    return {
      validator: this.patternValidator(/^[a-zA-Z0-9 ]*$/, 'noSpecialChars'),
      key: 'noSpecialChars',
      message
    };
  }

minDate(minDate: Date, message?: string): ValidationConfig {

  const validator: ValidatorFn = (control: AbstractControl): ValidationErrors | null => {

    if (!control.value) return null;

    const selected = new Date(control.value);

    return selected < minDate
      ? { minDate: true }
      : null;
  };

  return {
    validator,
    key: 'minDate',
    message: message ?? `Date must be after ${minDate.toLocaleDateString()}`
  };
}

maxDate(maxDate: Date, message?: string): ValidationConfig {

  const validator: ValidatorFn = (control: AbstractControl): ValidationErrors | null => {

    if (!control.value) return null;

    const selected = new Date(control.value);

    return selected > maxDate
      ? { maxDate: true }
      : null;
  };

  return {
    validator,
    key: 'maxDate',
    message: message ?? `Date must be before ${maxDate.toLocaleDateString()}`
  };
}


  onlyLetters(message = 'Only letters allowed'): ValidationConfig {
    return {
      validator: this.patternValidator(/^[A-Za-z ]*$/, 'onlyLetters'),
      key: 'onlyLetters',
      message
    };
  }

  // ===============================
  // 🔐 SECURITY
  // ===============================

  strongPassword(
    message = 'Password must contain uppercase, lowercase, number and special character'
  ): ValidationConfig {

    return {
      validator: this.patternValidator(
        /^(?=.*[a-z])(?=.*[A-Z])(?=.*\d)(?=.*[@$!%*?&]).{8,}$/,
        'strongPassword'
      ),
      key: 'strongPassword',
      message
    };
  }

  // ===============================
  // ⭐ PRESETS (USE THESE!)
  // ===============================

  nameValidators(): ValidationConfig[] {
    return [
      this.required(),
      this.noStartSpace(),
      this.notOnlySpaces(),
      this.noStartDigit(),
      this.onlyLetters(),
      this.minLength(2),
      this.maxLength(50)
    ];
  }

  mobileValidators(): ValidationConfig[] {
    return [
      this.required(),
      this.mobile()
    ];
  }

  passwordValidators(): ValidationConfig[] {
    return [
      this.required(),
      this.strongPassword(),
      this.minLength(8),
      this.maxLength(20)
    ];
  }

}
