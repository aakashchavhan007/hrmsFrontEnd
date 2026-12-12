// import { Alert } from '../models/alert.model'; // Adjust path as needed

import { ConfirmationModel } from "app/_shared/models/confirmation-model";


export const ALERT_MESSAGES = {
  CONFIRM_DELETE: <ConfirmationModel>{
    title: 'Are you sure?',
    text: "You won't be able to revert this!",
    icon: 'warning',
    showCancelButton: true,
    confirmButtonText: 'Yes, delete it!',
    cancelButtonText: 'No, cancel!',
    reverseButtons: true,
  },
  CONFIRM_INACTIVE: <ConfirmationModel>{
    title: 'Are you sure?',
    text: "This action cannot be undone.",
    icon: 'warning',
    showCancelButton: true,
    confirmButtonText: 'Yes, deactivate it!',
    cancelButtonText: 'No, cancel!',
    reverseButtons: true,
  },

  CONFIRM_ACTIVE: <ConfirmationModel>{
    title: 'Are you sure?',
    text: "This action cannot be undone.",
    icon: 'warning',
    showCancelButton: true,
    confirmButtonText: 'Yes, activate it!',
    cancelButtonText: 'No, cancel!',
    reverseButtons: true,
  },
  SAVE_CONFIRM: <ConfirmationModel>{
    title: 'Are you sure?',
    text: "You won't be able to save this!",
    icon: 'warning',
    showCancelButton: true,
    confirmButtonText: 'Yes, save it!',
    cancelButtonText: 'No, cancel!',
    reverseButtons: true,
  },
  GO_BACK_CONFIRM: <ConfirmationModel>{
    title: 'Are you sure?',
    text: "You won't be able to go back!",
    icon: 'warning',
    showCancelButton: true,
    confirmButtonText: 'Yes, go it!',
    cancelButtonText: 'No, cancel!',
    reverseButtons: true,
  },
  SUCCESS: <ConfirmationModel>{
    title: 'Success!',
    text: 'Your action was completed successfully.',
    icon: 'success',
    showCancelButton: false,
    confirmButtonText: 'Yes, delete it!',
    cancelButtonText: 'No, cancel!',
    reverseButtons: true,
  },
  ERROR: <ConfirmationModel>{
    title: 'Error!',
    text: 'Something went wrong. Please try again.',
    icon: 'error',
    showCancelButton: false,
    confirmButtonText: 'Yes, delete it!',
    cancelButtonText: 'No, cancel!',
    reverseButtons: true,
  },
  WARNING: <ConfirmationModel>{
    title: 'Warning!',
    text: 'Are you sure you want to proceed?',
    icon: 'warning',
    showCancelButton: true,
    confirmButtonText: 'Yes, delete it!',
    cancelButtonText: 'No, cancel!',
    reverseButtons: true,
  }
};

export const MY_FORMATS = {
  parse: {
    dateInput: 'DD-MM-YYYY', // Parsing format
  },
  display: {
    dateInput: 'DD-MM-YYYY', // Display format
    monthYearLabel: 'MMM YYYY',
    dateA11yLabel: 'DD-MM-YYYY',
    monthYearA11yLabel: 'MMMM YYYY',
  },
};