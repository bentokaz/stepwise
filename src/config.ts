/**
 * Web app URL of the feedback collector (apps-script/Code.gs), ending in /exec.
 * Leave empty to keep the feedback button but show that sending isn't set up yet.
 */
export const FEEDBACK_URL = 'https://script.google.com/macros/s/AKfycbxCvMEN2rOsrm8JzBPtwRFbt6KH3pEtW2hCl2swEyxBVUDHBHHTNzoxwRRVIJ5xvvby/exec';

/** Cloud saving needs the version of Code.gs that has it. Turn on once that version is deployed. */
export const CLOUD_SAVE: boolean = false;
