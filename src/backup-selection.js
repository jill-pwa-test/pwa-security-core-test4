// Snapshot once before the UI disables inputs or crosses an await boundary.
export function captureBackupSelection({targetInput,safetyInput,sourceInput,plainInput,overwriteInput,legacyInput}){
 return Object.freeze({target:targetInput.files[0],saved:safetyInput.files[0],source:sourceInput.value.trim(),plain:plainInput.checked===true,overwrite:overwriteInput.checked===true,legacy:legacyInput.checked===true});
}
export const sameBackupSelection=(a,b)=>!!a&&!!b&&a.target===b.target&&a.saved===b.saved&&a.source===b.source&&a.plain===b.plain;
