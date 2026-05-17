export type CasualtyRecord = {
  id: string;
  lastName: string;
  firstName: string;
  middleName: string | null;
  fullName: string;
  branch: string | null;
  rank: string | null;
  paygrade: string | null;
  occupationCode: string | null;
  occupation: string | null;
  unit: string | null;
  gender: string | null;
  homeCity: string | null;
  homeCounty: string | null;
  homeStateCode: string | null;
  homeStateName: string | null;
  homeCountry: string | null;
  dateOfBirth: string | null;
  dateOfCasualty: string | null;
  yearOfCasualty: number | null;
  casualtyCountry: string | null;
  casualtyCity: string | null;
  casualtyCategory: string | null;
  hostile: boolean | null;
  remainsRecovered: boolean | null;
  panel: string | null;
  line: string | null;
  panelLine: string | null;

  // Sensitive fields: matching signal only. Never surface in UI or in
  // `reasoning` strings. See CLAUDE.md.
  race: string | null;
  ethnicGroup: string | null;
  religion: string | null;
  maritalStatus: string | null;
  casualtyReason: string | null;
  casualtyCircumstances: string | null;
};
