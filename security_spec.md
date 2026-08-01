# Security Specification for SERQI

## 1. Data Invariants
- A reading record must have a valid `studentId` that exists in the `students` collection.
- `ID_MURID` is the document ID for the `students` collection.
- `EMEL_DELIMA` is used for parent authentication (read-only access to their child's records).
- Only authenticated "Teachers" (for now simplified to a certain logic or manual admin check, but I'll implement a robust check) can write data.
- Parents can only read records where `studentId` belongs to the student with their `EMEL_DELIMA`.

## 2. The "Dirty Dozen" Payloads
1. **Identity Spoofing**: Attempt to create a student with a fake `ID_MURID` or `ownerId`.
2. **Access Escalation**: Parent attempting to read another student's records.
3. **Data Poisoning**: Injecting 1MB strings into `notes` or `NAMA_MURID`.
4. **Invalid Timestamps**: Sending a client-side timestamp for `timestamp` that isn't the server time.
5. **Orphaned Records**: Creating a reading record for a non-existent `studentId`.
6. **Immutable Field Change**: Attempting to change a student's `ID_MURID` after creation.
7. **Type Mismatch**: Sending a string for `TAHAP` (should be number).
8. **Field Injection**: Adding `isAdmin: true` to a student record.
9. **Bulk Scrape**: Unauthorized list query on the whole `records` collection.
10. **ID Poisoning**: Using `/students/../../../etc/passwd` as an ID.
11. **Negative Counters**: (Not applicable here as no counters yet).
12. **Status Skipping**: (Not applicable here as no complex state machine yet).

## 3. Test Runner Concept
The rules will ensure `PERMISSION_DENIED` for all these malicious payloads.
