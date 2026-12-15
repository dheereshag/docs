export interface CandidateDTO {
  id: number;
  firstName: string;
  middleName: string;
  lastName: string;
  /** Derived dynamically from firstName + middleName + lastName */
  fullName: string;
  role: string;
  addressLine1: string;
  addressLine2: string;
  city: string;
  state: string;
  pinCode: string;
  taxId: string;
  monthlyCompensationInr: number;
}
