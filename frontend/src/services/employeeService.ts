import type { Employee, EmployeeFilters, Role } from "@/types";
import { api } from "@/lib/api";

interface EmployeeRecord {
  _id: string;
  employeeId: string;
  fullName: string;
  email: string;
  phone: string;
  department: string;
  designation: string;
  role: Role;
  isActive: boolean;
  mustChangePassword: boolean;
  createdAt: string;
  updatedAt: string;
}

export interface EmployeeCreateInput {
  employeeId: string;
  fullName: string;
  email: string;
  phone: string;
  department: string;
  designation: string;
  tempPassword?: string;
}

export type EmployeeUpdateInput = Partial<
  Pick<EmployeeCreateInput, "fullName" | "email" | "phone" | "department" | "designation">
> & { isActive?: boolean };

export interface EmployeeCreateResult {
  employee: Employee;
  temporaryPassword: string;
}

function mapEmployee(record: EmployeeRecord): Employee {
  const [firstName = "", ...lastNameParts] = record.fullName.trim().split(/\s+/);
  return {
    id: record._id,
    employeeId: record.employeeId,
    firstName,
    lastName: lastNameParts.join(" "),
    email: record.email,
    phone: record.phone,
    department: record.department,
    position: record.designation,
    role: record.role,
    status: record.isActive ? "active" : "inactive",
    joinDate: record.createdAt,
  };
}

export const employeeService = {
  async list(filters?: EmployeeFilters): Promise<Employee[]> {
    const search = filters?.search?.trim();
    const { data } = await api.get<EmployeeRecord[]>("/employees", {
      params: search ? { search } : undefined,
    });
    return data.map(mapEmployee);
  },

  async getById(id: string): Promise<Employee> {
    const { data } = await api.get<EmployeeRecord>(`/employees/${id}`);
    return mapEmployee(data);
  },

  async create(input: EmployeeCreateInput): Promise<EmployeeCreateResult> {
    const body = {
      employeeId: input.employeeId,
      fullName: input.fullName,
      email: input.email,
      phone: input.phone,
      department: input.department,
      designation: input.designation,
      ...(input.tempPassword ? { tempPassword: input.tempPassword } : {}),
    };
    const { data } = await api.post<{ employee: EmployeeRecord; temporaryPassword: string }>("/employees", body);
    return { employee: mapEmployee(data.employee), temporaryPassword: data.temporaryPassword };
  },

  async update(id: string, input: EmployeeUpdateInput): Promise<Employee> {
    const body = {
      ...(input.fullName !== undefined ? { fullName: input.fullName } : {}),
      ...(input.email !== undefined ? { email: input.email } : {}),
      ...(input.phone !== undefined ? { phone: input.phone } : {}),
      ...(input.department !== undefined ? { department: input.department } : {}),
      ...(input.designation !== undefined ? { designation: input.designation } : {}),
      ...(input.isActive !== undefined ? { isActive: input.isActive } : {}),
    };
    const { data } = await api.put<EmployeeRecord>(`/employees/${id}`, body);
    return mapEmployee(data);
  },

  async setStatus(id: string, status: "active" | "inactive"): Promise<Employee> {
    const { data } = await api.patch<EmployeeRecord>(`/employees/${id}/status`, {
      isActive: status === "active",
    });
    return mapEmployee(data);
  },
};
