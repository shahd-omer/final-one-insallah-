export type EmployeeSessionStatus = "open" | "close";

export type EmployeeSessionRecord = {
  _id: string;
  employeeName: {
    _id?: string;
    name: string;
  };
  status: EmployeeSessionStatus;
  timestamp?: string | null;
};

export type EmployeeSessionHistoryRecord = {
  _id: string;
  employeeName: {
    _id?: string;
    name: string;
  };
  start?: string | null;
  end?: string | null;
};

export type OwnEmployeeSession = {
  _id?: string;
  start?: string | null;
  end?: string | null;
  status?: EmployeeSessionStatus;
};
