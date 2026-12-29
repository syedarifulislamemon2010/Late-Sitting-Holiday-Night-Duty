export interface Cell {
  id: number;
  name: string;
  description: string | null;
}

export interface Employee {
  id: number;
  name: string;
  designation: string;
  bankId: string | null;
  fileNo: string | null;
  cellId: number;
  mobile: string | null;
  cell?: Cell;
}

export interface RequisitionItem {
  id?: number;
  serialNo: string;
  officerUserId?: number | null;
  officerNameSnapshot: string;
  officerDesignationSnapshot: string;
  hardwareLabel: string;
}

export interface Requisition {
  id: number;
  requesterUserId: number;
  cellName: string;
  hardwareType: string;
  upsAction: string;
  subjectLine: string;
  requisitionDate: string;
  mode: 'INDIVIDUAL' | 'MULTIPLE';
  status: string;
  createdAt: string;
  items: RequisitionItem[];
  requester?: {
    id: number;
    name: string;
    username: string;
  };
}
